import { AIM, CREW, WORLD } from '../../../shared/constants.js';
import { launchState, placement, previewDots, rangeScale } from '../../../shared/ballistics.js';
import { THEMES } from '../../../shared/themes.js';
import { WEAPONS } from '../../../shared/weapons.js';
import { drawLauncher } from '../art/crew.js';
import { INK } from '../art/ink.js';
import { drawProjectile } from '../art/weapons.js';
import { drawChest, drawCloud, drawIsland, drawSky, drawSun, drawWave } from '../art/world.js';
import { Effects } from './effects.js';
import { stampCrew, stampObstacle, stampRaft } from './sprites.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const PAN_SECONDS = 0.8;
const PAN_DISTANCE = 1500;
const CLOSE_UP_ZOOM = 0.62;
const TEAM_COLOR = { left: '#ff5a3c', right: '#2f7fe8' };

const CLOUD_SPOTS = [
  [-620, 0.1, 0, 1.1], [-250, 0.24, 1, 0.9], [90, 0.07, 2, 0.95], [430, 0.28, 0, 0.8], [760, 0.13, 1, 1.2], [1090, 0.2, 2, 1],
];

/** Position on a keyframed track at time t. Tracks are [[t, x, y], ...]. */
function along(points, t) {
  if (t <= points[0][0]) return { x: points[0][1], y: points[0][2], vx: 0, vy: 0, done: false };
  let lo = 0;
  let hi = points.length - 1;
  if (t >= points[hi][0]) return { x: points[hi][1], y: points[hi][2], vx: 0, vy: 0, done: true };
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] <= t) lo = mid;
    else hi = mid;
  }
  const [t0, x0, y0] = points[lo];
  const [t1, x1, y1] = points[hi];
  const k = (t - t0) / (t1 - t0 || 1);
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, vx: (x1 - x0) / (t1 - t0 || 1), vy: (y1 - y0) / (t1 - t0 || 1), done: false };
}

/**
 * The battlefield. It is fed server snapshots and draws them; it never decides
 * the outcome of anything. Shots are played back from the server's keyframes.
 */
export class BattleScene {
  constructor(canvas, { serverNow, meId }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.serverNow = serverNow;
    this.meId = meId;
    this.fx = new Effects();
    this.state = null;
    this.aim = null;
    this.view = 'auto';
    this.insets = { top: 0, bottom: 0 };
    this.wantedInsets = { top: 0, bottom: 0 };
    this.cam = { x: 0, y: -160, zoom: 0.8, ready: false };
    this.drift = 0;
    this.pan = null;
    this.duel = null;
    this.enter = 1;
    this.bob = 1;
    this.recoil = 0;
    this.shotClock = null;
    this.moods = new Map();
    this.time = 0;
    this.last = 0;
    this.slow = 0;
    this.quality = 1;
    this.touch = matchMedia('(pointer: coarse)').matches;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.fx.max = this.touch ? 150 : 340;
    this.resize();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.frame = this.frame.bind(this);
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    if (this.w !== w || this.h !== h) this.cam.ready = false;
    this.w = w;
    this.h = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.touch ? 2 : 2.5) * this.quality;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
  }

  /** Space covered by the HUD. The camera eases to a new size so the view never jumps. */
  setInsets(top, bottom) {
    this.wantedInsets = { top, bottom };
    if (!this.cam.ready) this.insets = { ...this.wantedInsets };
  }

  // --- state ----------------------------------------------------------------

  setState(state) {
    const before = this.state;
    this.state = state;
    if (!state.battle) return;
    this.playersById = new Map(state.players.map((p) => [p.id, p]));
    if (before && before.round !== state.round) {
      this.fx.clear();
      this.moods.clear();
      this.view = 'auto';
    }
    const duel = this.duelNow();
    const old = this.duel;
    const key = (d) => d && `${d.left}|${d.right}`;
    if (duel && key(duel) !== key(old)) {
      if (old && before?.battle && before.round === state.round && old.left !== duel.left && !document.hidden) {
        this.pan = { from: { duel: old, battle: before.battle }, age: 0 };
      } else if (duel.right && duel.right !== old?.right) this.enter = 0;
      if (!old || before?.round !== state.round) this.enter = 1;
    }
    this.duel = duel;
    if (state.turn?.id !== before?.turn?.id) {
      this.aim = state.turn?.aim ? { ...state.turn.aim } : null;
      this.shownAim = null;
      this.view = 'auto';
      this.pendingTicks = state.turn?.ticks?.length ? { at: this.time + (this.pan ? PAN_SECONDS : 0.25), events: state.turn.ticks } : this.pendingTicks;
    }
    if (state.phase === 'round_end' && before?.phase !== 'round_end' && state.lastTicks?.length) this.pendingTicks = { at: this.time, events: state.lastTicks };
    if (state.shot?.id !== before?.shot?.id) this.shotClock = null;
    else if (state.shot && state.shot.rev !== before.shot.rev && this.shotClock != null) this.shotClock = Math.min(this.shotClock, state.shot.splitAt - 0.01);
  }

  duelNow() {
    const { mode, turn, shot, battle, phase } = this.state;
    if (mode === 'clash') return { left: 'left', right: 'right', attacker: shot?.duel.attacker ?? this.raftOf(turn?.shooterId)?.id ?? 'left' };
    if (shot) return shot.duel;
    if (turn) return { left: turn.shooterId, right: turn.targetId, attacker: 'left' };
    if (this.duel && phase === 'round_end') return this.duel;
    const mine = battle.rafts.find((r) => r.id === this.meId) ?? battle.rafts[0];
    const other = battle.rafts.find((r) => r.id !== mine.id);
    return { left: mine.id, right: other?.id, attacker: 'left' };
  }

  setAim(aim) {
    this.aim = aim;
  }

  raftOf(playerId) {
    return this.state.battle.rafts.find((r) => r.modules.some((m) => m.playerId === playerId));
  }

  raftIn(battle, id) {
    return battle.rafts.find((r) => r.id === id);
  }

  /** The active shooter and how their raft is placed, or null. */
  shooterSpot() {
    const { state } = this;
    if (!state?.battle || !state.turn || !this.duel) return null;
    const raft = this.raftOf(state.turn.shooterId);
    const crew = raft?.crew.find((c) => c.id === state.turn.crewId);
    if (!crew) return null;
    const side = this.duel.left === raft.id ? 'left' : 'right';
    const { dir, cx } = placement(side, raft.width);
    const module = raft.modules.find((m) => m.playerId === state.turn.shooterId);
    const left = this.raftIn(state.battle, this.duel.left);
    const right = this.raftIn(state.battle, this.duel.right);
    return { raft, crew, module, dir, cx, x: cx + dir * crew.x, y: crew.y, scale: rangeScale(left?.width ?? WORLD.MODULE_W, right?.width ?? WORLD.MODULE_W) };
  }

  /** Mouse aiming: point from the crew's shoulder, further out is more power. */
  aimFromPoint(px, py) {
    const spot = this.shooterSpot();
    if (!spot) return null;
    const x = (px - this.w / 2) / this.cam.zoom + this.cam.x;
    const y = (py - this.centreY()) / this.cam.zoom + this.cam.y;
    const dx = (x - spot.x) * spot.dir;
    const dy = spot.y - CREW.SHOULDER - y;
    const angle = clamp((Math.atan2(dy, Math.max(dx, 0.001)) * 180) / Math.PI, AIM.MIN_ANGLE, AIM.MAX_ANGLE);
    const reach = Math.min(340, (this.w * 0.5) / this.cam.zoom);
    return { angle, power: clamp((Math.hypot(dx, dy) / reach) * 100, AIM.MIN_POWER, AIM.MAX_POWER) };
  }

  get panning() {
    return Boolean(this.pan);
  }

  // --- camera ---------------------------------------------------------------

  centreY() {
    return this.insets.top + (this.h - this.insets.top - this.insets.bottom) / 2;
  }

  usableHeight() {
    return Math.max(120, this.h - this.insets.top - this.insets.bottom);
  }

  spans() {
    const { battle } = this.state;
    const left = this.raftIn(battle, this.duel.left)?.width ?? WORLD.MODULE_W;
    const right = this.raftIn(battle, this.duel.right)?.width ?? WORLD.MODULE_W;
    return { x0: -WORLD.GAP / 2 - left - 42, x1: WORLD.GAP / 2 + right + 42 };
  }

  /** y so the water sits low in the frame, leaving the sky for lobs. */
  restY(zoom) {
    const tall = this.usableHeight() / zoom;
    // Portrait keeps a strip of open water for the buttons above the panel.
    const below = Math.max(clamp(tall * 0.16, 46, 150), this.h > this.w ? 74 / zoom : 0);
    return below - tall / 2;
  }

  wantedCamera() {
    const { x0, x1 } = this.spans();
    const h = this.usableHeight();
    const fit = Math.min(this.w / (x1 - x0), h / 330, 1.7);
    this.fit = fit;
    const wide = { x: (x0 + x1) / 2, zoom: fit };
    let want = wide;
    const { phase } = this.state;
    if (this.playing) {
      const close = clamp(fit * 1.7, 0.6, 0.85);
      if (fit < CLOSE_UP_ZOOM && this.focus) {
        const half = this.w / 2 / close;
        want = { zoom: close, x: clamp(this.focus.x, x0 + half, Math.max(x0 + half, x1 - half)) };
      } else want = wide;
      let y = this.restY(want.zoom);
      if (this.focus) y = Math.min(y, this.focus.y + (h / want.zoom) * 0.3);
      return { ...want, y };
    }
    if (this.view !== 'auto' && phase === 'aim') {
      const spot = this.shooterSpot();
      if (spot) {
        const zoom = clamp(this.w / 420, fit, 1.1);
        const half = this.w / 2 / zoom;
        const near = spot.dir * (WORLD.GAP / 2 + Math.min(half - 30, 170));
        want = { zoom, x: x1 - x0 > half * 2 ? clamp(near, x0 + half, x1 - half) : wide.x };
      }
    }
    return { ...want, y: this.restY(want.zoom) };
  }

  moveCamera(dt) {
    if (!this.cam.ready) {
      this.insets = { ...this.wantedInsets };
      Object.assign(this.cam, this.wantedCamera(), { ready: true });
      return;
    }
    const k = 1 - Math.exp(-dt * (this.playing ? 7 : 5));
    for (const side of ['top', 'bottom']) this.insets[side] += (this.wantedInsets[side] - this.insets[side]) * k;
    const want = this.wantedCamera();
    this.cam.zoom *= (want.zoom / this.cam.zoom) ** k;
    this.cam.x += (want.x - this.cam.x) * k;
    this.cam.y += (want.y - this.cam.y) * k;
  }

  // --- frame ----------------------------------------------------------------

  frame(now) {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    this.time += dt;
    if (!this.state?.battle || !this.duel || !this.w) return;
    this.watchSpeed(dt);
    this.stepShot(dt);
    if (this.pan) {
      this.pan.age += dt;
      if (this.pan.age >= PAN_SECONDS) {
        this.drift += PAN_DISTANCE;
        this.pan = null;
      }
    }
    this.enter = Math.min(1, this.enter + dt / 0.65);
    const settle = this.playing ? 0 : this.state.phase === 'aim' ? 0.4 : 1;
    this.bob += (settle - this.bob) * (1 - Math.exp(-dt * 5));
    this.recoil *= Math.exp(-dt * 10);
    if (this.pendingTicks && this.time >= this.pendingTicks.at) this.showTicks();
    this.smoothAim(dt);
    this.moveCamera(dt);
    this.fx.update(dt);
    this.render();
  }

  /** Drop the backing resolution if the device can't keep up. */
  watchSpeed(dt) {
    if (document.hidden || dt >= 0.05) return;
    this.slow = this.slow * 0.97 + dt * 0.03;
    if (this.time > 2 && this.slow > 0.023 && this.quality > 0.55) {
      this.quality -= 0.15;
      this.slow = 0.014;
      this.fx.max = Math.max(90, this.fx.max * 0.75);
      this.resize();
    }
  }

  smoothAim(dt) {
    const mine = this.state.turn?.shooterId === this.meId;
    if (!this.aim) {
      this.shownAim = null;
      return;
    }
    if (mine || !this.shownAim) this.shownAim = { ...this.aim };
    else {
      const k = 1 - Math.exp(-dt * 14);
      this.shownAim.angle += (this.aim.angle - this.shownAim.angle) * k;
      this.shownAim.power += (this.aim.power - this.shownAim.power) * k;
      this.shownAim.weaponId = this.aim.weaponId;
    }
  }

  // --- shot playback --------------------------------------------------------

  get shotTime() {
    const { shot } = this.state;
    return shot ? (this.serverNow() - shot.startedAt) / 1000 : 0;
  }

  stepShot() {
    const { shot } = this.state;
    this.playing = Boolean(shot);
    if (!shot) {
      this.focus = null;
      return;
    }
    const t = this.shotTime;
    // Joining part-way through: apply what already happened without replaying its effects.
    const behind = t - (this.shotClock ?? 0) > 0.6;
    const since = behind ? t - 0.05 : (this.shotClock ?? -1);
    if (t > since) {
      for (const e of shot.result.events) if (e.t > since && e.t <= t) this.play(e, shot);
      this.shotClock = t;
    }
    let lead = null;
    for (const track of shot.result.tracks) {
      const p = along(track.points, t);
      if (t >= track.points[0][0] - 0.02 && !p.done) lead = lead ? { x: (lead.x + p.x) / 2, y: Math.min(lead.y, p.y) } : p;
    }
    if (lead) {
      this.focus = { x: lead.x, y: lead.y };
      if (WEAPONS[shot.weaponId].skim && Math.abs(lead.y) < 8 && Math.random() < 0.7) this.fx.dust(lead.x - Math.sign(lead.vx || 1) * 14, -3, '#ffffff', 2);
    } else {
      const flying = this.airborne(shot, t);
      if (flying) this.focus = flying;
      else if (this.focus) this.focus = { x: this.focus.x, y: Math.max(this.focus.y, -140) };
    }
  }

  airborne(shot, t) {
    for (const [id, track] of Object.entries(shot.result.crewTracks)) {
      const p = along(track, t);
      if (t > track[0][0] && !p.done) {
        const w = this.crewWorld(id, p);
        if (w) return w;
      }
    }
    return null;
  }

  crewWorld(crewId, local) {
    const { battle } = this.state;
    for (const side of ['left', 'right']) {
      const raft = this.raftIn(battle, this.duel[side]);
      const c = raft?.crew.find((k) => k.id === crewId);
      if (!c) continue;
      const { dir, cx } = placement(side, raft.width);
      const now = local ?? (this.state.shot?.result.crewTracks[crewId] ? along(this.state.shot.result.crewTracks[crewId], this.shotTime) : c);
      return { x: cx + dir * now.x, y: now.y };
    }
    return null;
  }

  mood(crewId, mood, seconds) {
    this.moods.set(crewId, { mood, until: this.time + seconds });
  }

  cheer(playerId) {
    for (const c of this.raftOf(playerId)?.crew ?? []) if (c.playerId === playerId) this.mood(c.id, 'cheer', 1.8);
  }

  play(e, shot) {
    const w = WEAPONS[shot.weaponId];
    const { fx } = this;
    const at = e.crewId ? this.crewWorld(e.crewId) : null;
    switch (e.type) {
      case 'launch':
        this.recoil = 9;
        fx.dust(e.x, e.y, '#ffffff', 7);
        break;
      case 'split':
        fx.thump(e.x, e.y, shot.weaponId);
        break;
      case 'bounce':
        fx.dust(e.x, e.y + 6, '#fff3d6', 7);
        break;
      case 'pierce':
        fx.debris(e.x, e.y, e.through === 'crew' ? ['#ffffff', '#c3ccd6'] : ['#e8c890', '#a8652f', '#c3ccd6'], 10);
        break;
      case 'crush':
        fx.debris(e.x, e.y, ['#b8b19f', '#8a5426', '#7b8794', '#e8c890'], 20);
        fx.text('CRUSHED!', e.x, e.y - 26, { color: '#ffb52e', size: 23 });
        break;
      case 'splash':
        fx.splash(e.x, e.size);
        break;
      case 'skim':
        fx.splash(e.x, 0.7);
        break;
      case 'ramp':
        fx.splash(e.x, 0.8);
        break;
      case 'torpedo':
        fx.splash(e.x, 2.2);
        break;
      case 'impact':
        if (w.smoke) fx.dust(e.x, e.y, '#e4e9ee', 10);
        else if (w.blast) fx.blast(e.x, e.y, e.radius || w.blast, shot.weaponId);
        else fx.thump(e.x, e.y, shot.weaponId);
        break;
      case 'smoke':
        fx.burst(22, () => ({ x: e.x + (Math.random() - 0.5) * 150, y: e.y - Math.random() * 70, vx: (Math.random() - 0.5) * 60, vy: -12 - Math.random() * 18, r: 16 + Math.random() * 16, grow: 12, life: 1.1 + Math.random() * 0.7, color: '#dfe5ea', outline: true, drag: 1.5 }));
        fx.text('SMOKED!', e.x, e.y - 70, { color: '#eef2f5', size: 24 });
        break;
      case 'scorch':
        fx.burst(24, () => ({ x: e.x + (Math.random() - 0.5) * e.radius * 1.7, y: WORLD.DECK_Y - Math.random() * 12, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 90, r: 6 + Math.random() * 8, grow: -5, life: 0.4 + Math.random() * 0.4, color: ['#ffd22e', '#ff7a1a', '#e2412e'][Math.floor(Math.random() * 3)] }));
        if (e.count > 1) fx.text(`EXTRA SPICY x${e.count}`, e.x, WORLD.DECK_Y - 105, { color: '#ff8b3d', size: 22 });
        break;
      case 'hit': {
        if (at) fx.text(`-${e.damage}`, at.x, at.y - 72, { color: e.damage >= 30 ? '#ffe14a' : '#ffffff', size: 24 + Math.min(12, e.damage * 0.28) });
        this.mood(e.crewId, 'hurt', 0.75);
        break;
      }
      case 'ko':
        if (at) {
          fx.text('KO!', at.x, at.y - 96, { color: '#ff6b5a', size: 32, life: 1.5 });
          fx.dust(at.x, at.y - 20, '#ffffff', 10);
        }
        this.cheer(shot.shooterId);
        break;
      case 'overboard':
        fx.text('OVERBOARD!', e.x, -96, { color: '#ffe14a', size: 40, life: 1.9, rise: 40, edge: '#0f3d73' });
        this.cheer(shot.shooterId);
        break;
      case 'land':
        if (at) fx.dust(at.x, at.y, '#fff3d6', 5);
        break;
      default:
    }
  }

  showTicks() {
    const { events } = this.pendingTicks;
    this.pendingTicks = null;
    for (const e of events) {
      const at = this.crewWorld(e.crewId);
      if (!at) continue;
      if (e.type === 'hit') {
        this.fx.text(`-${e.damage}`, at.x, at.y - 72, { color: e.cause === 'burn' ? '#ff9d2b' : '#b6f25a', size: 25 });
        this.mood(e.crewId, 'hurt', 0.7);
      } else if (e.type === 'ko') this.fx.text('KO!', at.x, at.y - 98, { color: '#ff6b5a', size: 30 });
    }
  }

  // --- drawing --------------------------------------------------------------

  render() {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const slide = this.pan ? ease(this.pan.age / PAN_SECONDS) * PAN_DISTANCE : 0;
    const shake = this.calm ? 0 : this.fx.shake;
    const cam = { x: this.cam.x + (Math.random() - 0.5) * shake, y: this.cam.y + (Math.random() - 0.5) * shake, zoom: this.cam.zoom };
    const main = { x: 0, y: 0, w: this.w, h: this.h, cy: this.centreY(), cam };
    this.drawView(main, slide, false);
    const { zoom } = cam;
    this.fx.drawTexts(ctx, (x, y) => [(x - cam.x) * zoom + this.w / 2, (y - cam.y) * zoom + main.cy], zoom, this.w);
    if (this.playing) this.drawOffscreenMarker(main);
    this.drawCloseUps();
  }

  /** Draw the whole world through one camera into one rectangle. */
  drawView(view, slide, isInset) {
    const { ctx } = this;
    const { cam } = view;
    const cx = view.x + view.w / 2;
    const waterY = view.cy + (WORLD.WATER_Y - cam.y) * cam.zoom;
    const sea = cam.x + this.drift + slide;

    ctx.save();
    ctx.translate(view.x, 0);
    drawSky(ctx, view.w, view.y + view.h, Math.max(view.y + 60, waterY));
    if (!isInset) this.drawBackdrop(view, waterY, sea);
    const wave = (o) => drawWave(ctx, { w: view.w, h: view.y + view.h, camX: sea, zoom: cam.zoom, t: this.time, ...o, y: waterY + o.y * cam.zoom });
    wave({ y: -13, length: 210, height: 5, speed: 0.9, color: '#4db4f2', crest: '#bfe8ff' });
    if (!isInset) this.drawChests(view, waterY, sea);
    wave({ y: -4, length: 170, height: 5, speed: -1.1, color: '#3aa2ea', crest: null });
    ctx.restore();

    ctx.save();
    ctx.translate(cx, view.cy);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
    this.pixel = cam.zoom * this.dpr;
    this.zoom = cam.zoom;
    if (this.pan && !isInset) {
      const old = this.pan.from;
      ctx.save();
      ctx.translate(-slide, 0);
      this.drawDuel(old.battle, old.duel, { live: false, zoom: cam.zoom });
      ctx.restore();
      ctx.translate(PAN_DISTANCE - slide, 0);
    }
    this.drawDuel(this.state.battle, this.duel, { live: true, zoom: cam.zoom, isInset });
    ctx.restore();

    ctx.save();
    ctx.translate(view.x, 0);
    wave({ y: 5, length: 150, height: 5, speed: 1.3, color: '#2f93e2d9', crest: '#d9f3ff' });
    wave({ y: 24, length: 230, height: 7, speed: -0.9, color: '#2380d2e6', crest: '#7cc6f5' });
    wave({ y: 58, length: 300, height: 8, speed: 0.7, color: '#1a6bbd', crest: '#4da3e4' });
    ctx.restore();

    ctx.save();
    ctx.translate(cx, view.cy);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x + (this.pan ? PAN_DISTANCE - slide : 0), -cam.y);
    this.drawProjectiles();
    this.fx.draw(ctx);
    ctx.restore();

    if (!isInset) this.drawLabels(view, slide);
  }

  drawBackdrop(view, waterY, sea) {
    const { ctx, time } = this;
    const unit = clamp(view.h / 620, 0.62, 1.25);
    drawSun(ctx, view.w * 0.84, view.y + this.insets.top + 62 * unit, 30 * unit);
    const span = 1700;
    for (const [x, y, kind, s] of CLOUD_SPOTS) {
      const px = ((((x - sea * 0.12 - time * (5 + kind * 2)) % span) + span) % span) - 200;
      if (px > view.w + 160) continue;
      ctx.save();
      ctx.translate(px, this.insets.top + 26 + y * (waterY - this.insets.top) * 1.5);
      ctx.scale(s * unit, s * unit);
      drawCloud(ctx, kind);
      ctx.restore();
    }
    const range = 2100;
    [[120, 1, 1.25], [700, 0, 1], [1180, 1, 0.9], [1700, 0, 0.8]].forEach(([x, kind, s]) => {
      const px = ((((x - sea * 0.25) % range) + range) % range) - 160;
      if (px > view.w + 160) return;
      ctx.save();
      ctx.translate(px, waterY - 13 * view.cam.zoom);
      ctx.scale(s * unit, s * unit);
      drawIsland(ctx, kind);
      ctx.restore();
    });
  }

  drawChests(view, waterY, sea) {
    const { ctx, time } = this;
    const { zoom } = view.cam;
    for (let i = Math.floor((sea - view.w / zoom) / 620); i <= Math.ceil((sea + view.w / zoom) / 620); i++) {
      const jitter = ((i * 9301 + 49297) % 233) - 116;
      const x = (i * 620 + 250 + jitter - sea) * zoom + view.w / 2;
      ctx.save();
      ctx.translate(x, waterY + (-15 + Math.sin(time * 1.4 + i * 2.1) * 3) * zoom);
      ctx.rotate(Math.sin(time * 1.1 + i) * 0.09);
      ctx.scale(zoom * 0.72, zoom * 0.72);
      drawChest(ctx, i % 3 === 0);
      ctx.restore();
    }
  }

  sway(seed) {
    const k = this.bob * (this.calm ? 0.3 : 1);
    return { y: Math.sin(this.time * 1.5 + seed) * 3.2 * k, turn: Math.sin(this.time * 1.1 + seed * 1.7) * 0.012 * k };
  }

  drawDuel(battle, duel, { live, zoom, isInset }) {
    const { ctx } = this;
    for (const o of battle.obstacles) {
      ctx.save();
      const { y, turn } = this.sway(o.x);
      if (o.floats) {
        ctx.translate(o.x, y);
        ctx.rotate(turn * 2.4);
      } else ctx.translate(o.x, 0);
      stampObstacle(ctx, this.pixel, o);
      ctx.restore();
    }
    for (const side of ['left', 'right']) {
      const raft = this.raftIn(battle, duel[side]);
      if (!raft) continue;
      const { dir, cx } = placement(side, raft.width);
      const slide = live && side === 'right' && !isInset ? (1 - ease(this.enter)) * 620 : 0;
      ctx.save();
      const { y, turn } = this.sway(side === 'left' ? 0 : 2.4);
      ctx.translate(cx + slide, y);
      ctx.rotate(turn / Math.max(1, raft.width / 400));
      this.drawRaftGroup(raft, side, dir, live, zoom);
      ctx.restore();
    }
  }

  drawRaftGroup(raft, side, dir, live, zoom) {
    const { ctx, state } = this;
    const crew = raft.crew.map((c) => this.crewNow(c, live)).filter(Boolean);
    ctx.save();
    ctx.scale(dir, 1);
    // Rear modules first, so each front edge overlaps the one behind it.
    const modules = [...raft.modules].sort((a, b) => a.ox - b.ox);
    const broken = (m) => (live ? this.brokenNow(m) : m.broken);
    for (const m of modules) {
      ctx.save();
      ctx.translate(m.ox, 0);
      stampRaft(ctx, this.pixel, m.theme, m.tier, 'back', broken(m));
      ctx.restore();
    }
    for (const zone of this.zonesNow(raft, live)) this.drawZone(zone);
    for (const c of crew) if (!c.over) this.drawCrewMember(c, raft, live);
    for (const m of modules) {
      ctx.save();
      ctx.translate(m.ox, 0);
      if (m.tier) stampRaft(ctx, this.pixel, m.theme, m.tier, 'front', []);
      if (raft.modules.length > 1) this.drawSeam(m, raft);
      ctx.restore();
    }
    // Anyone past the edge falls in front of the hull.
    for (const c of crew) if (c.over) this.drawCrewMember(c, raft, live);
    ctx.restore();
    if (live) {
      for (const m of modules) if (this.smokedNow(m)) this.drawSmoke(dir * m.ox);
      this.drawBars(crew, dir, zoom);
      const spot = !state.shot && state.turn && this.shooterSpot();
      if (spot && spot.raft.id === raft.id) this.drawAim(spot, dir);
    }
  }

  drawSeam(m, raft) {
    const { ctx } = this;
    const rear = m.ox === Math.min(...raft.modules.map((q) => q.ox));
    if (rear) return;
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    for (const y of [-26, -12]) {
      ctx.moveTo(-108, y);
      ctx.lineTo(-92, y + 3);
    }
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#f3e2b8';
    ctx.stroke();
  }

  /** A crew member as they are right now, including mid-shot. */
  crewNow(c, live) {
    const shot = live ? this.state.shot : null;
    if (!shot) return c.alive ? { ...c, over: false, fall: 0 } : null;
    const t = this.shotTime;
    const now = { ...c, over: false, fall: 0 };
    for (const e of shot.result.events) {
      if (e.t > t || e.crewId !== c.id) continue;
      if (e.type === 'hit') now.hp = e.hp;
      if (e.type === 'ko') now.gone = t - e.t;
      if (e.type === 'overboard') now.over = true;
      if (e.type === 'bubble') now.bubble = true;
      if (e.type === 'bubble_pop') now.bubble = false;
    }
    if (!c.alive || now.gone > 0.8) return null;
    const track = shot.result.crewTracks[c.id];
    if (track) {
      const p = along(track, t);
      now.x = p.x;
      now.y = p.y;
      now.vx = p.vx;
      now.flying = !p.done && t > track[0][0] && Math.abs(p.vy) > 24;
      if (now.over && (p.done || p.y > 34)) return null;
    }
    return now;
  }

  brokenNow(m) {
    const { shot } = this.state;
    const extra = shot?.result.events.filter((e) => e.type === 'crush' && e.playerId === m.playerId && e.t <= this.shotTime).map((e) => e.part) ?? [];
    return extra.length ? [...new Set([...m.broken, ...extra])] : m.broken;
  }

  zonesNow(raft, live) {
    const { shot } = this.state;
    if (!live || !shot) return raft.zones;
    const fresh = shot.result.events.filter((e) => e.type === 'zone' && e.raftId === raft.id && e.t <= this.shotTime).map((e) => e.zone);
    return [...raft.zones, ...fresh];
  }

  smokedNow(m) {
    const { shot } = this.state;
    return m.smoked || shot?.result.events.some((e) => e.type === 'smoke' && e.playerIds.includes(m.playerId) && e.t <= this.shotTime);
  }

  drawCrewMember(c, raft, live) {
    const { ctx, state } = this;
    const module = raft.modules.find((m) => m.playerId === c.playerId);
    const seed = c.slot * 1.9 + c.x * 0.03;
    const shooting = live && state.turn?.crewId === c.id && state.phase !== 'target';
    const mood = this.moods.get(c.id);
    let look = mood && mood.until > this.time ? mood.mood : 'idle';
    if (state.phase === 'round_end' && this.wonRound(raft)) look = 'cheer';
    if (c.flying || c.bubble) look = 'fly';
    if (c.gone) look = 'hurt';
    if (shooting && (look === 'idle' || !state.shot)) look = 'aim';
    ctx.save();
    ctx.translate(c.x, c.y + 1);
    if (c.gone) {
      ctx.globalAlpha = Math.max(0, 1 - c.gone / 0.8);
      ctx.rotate(-Math.min(1, c.gone * 5) * 1.5);
    } else if (c.flying) {
      ctx.translate(0, -28);
      ctx.rotate(clamp(c.vx / 420, -0.7, 0.7) + (c.over ? Math.sin(this.time * 9) * 0.35 : 0));
      ctx.translate(0, 28);
    } else if (look === 'cheer') ctx.translate(0, -Math.abs(Math.sin(this.time * 8 + seed)) * 8);
    else {
      const breathe = 1 + Math.sin(this.time * 2.6 + seed) * 0.012;
      ctx.scale(2 - breathe, breathe);
    }
    stampCrew(ctx, this.pixel, module.theme, c.slot, look, look === 'idle' && Math.sin(this.time * 0.9 + seed * 5) > 0.985);
    if (look === 'aim') {
      const aim = state.shot ?? this.shownAim ?? { angle: AIM.DEFAULT_ANGLE, power: 0 };
      drawLauncher(ctx, module.theme, c.slot, THEMES[module.theme].color, aim.angle, this.recoil);
    }
    if (c.bubble) {
      ctx.fillStyle = '#bfeeff66';
      ctx.strokeStyle = '#2f7fb5';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -32, 42 + Math.sin(this.time * 8) * 1.4, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -32, 33, 3.5, 4.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  wonRound(raft) {
    return this.state.lastRound?.winner === raft.id;
  }

  drawZone(zone) {
    const { ctx, time } = this;
    const acid = zone.type === 'acid';
    ctx.save();
    ctx.translate(zone.x, zone.y);
    if (acid) {
      ctx.fillStyle = '#7ccf2c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 2, zone.r, 6.5, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d8ff9a';
      for (let i = 0; i < 5; i++) {
        const k = (time * 0.8 + i * 0.37) % 1;
        ctx.globalAlpha = 1 - k;
        ctx.beginPath();
        ctx.arc(((i * 0.41 + 0.1) % 1) * zone.r * 1.6 - zone.r * 0.8, -k * 16, 2 + k * 3.4, 0, TAU);
        ctx.fill();
      }
    } else {
      for (const [color, size] of [['#e2412e', 1.25], ['#ff9d2b', 0.92], ['#ffe14a', 0.52]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-zone.r, 3);
        const n = 7;
        for (let i = 0; i < n; i++) {
          const x = -zone.r + ((i + 0.5) / n) * zone.r * 2;
          const tall = (15 + Math.sin(time * 9 + i * 2.3) * 6) * size * (1 - Math.abs(x / zone.r) * 0.45);
          ctx.quadraticCurveTo(x - 5, -tall * 0.4, x, -tall);
          ctx.quadraticCurveTo(x + 5, -tall * 0.4, x + zone.r / n, 1);
        }
        ctx.lineTo(zone.r, 3);
        ctx.closePath();
        ctx.fill();
        if (size > 1) {
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  drawSmoke(x) {
    const { ctx, time } = this;
    ctx.save();
    ctx.translate(x, WORLD.DECK_Y - 34);
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#d5dce2';
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + time * 0.25;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (28 + i * 6.2), Math.sin(a * 1.3) * 24 - (i % 3) * 13, 25 + (i % 4) * 5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  drawBars(crew, dir, zoom) {
    const { ctx, state } = this;
    const w = Math.max(36, 30 / zoom);
    const h = Math.max(6.5, 5.5 / zoom);
    for (const c of crew) {
      if (c.over || c.gone) continue;
      const x = dir * c.x - w / 2;
      const hat = state.phase === 'round_end' ? 14 : 0;
      const y = c.y - 90 - h - hat;
      const k = clamp(c.hp / c.maxHp, 0, 1);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.roundRect(x - 2 / zoom, y - 2 / zoom, w + 4 / zoom, h + 4 / zoom, h);
      ctx.fill();
      ctx.fillStyle = k > 0.55 ? '#5ed13c' : k > 0.28 ? '#ffc52e' : '#ff4d3c';
      ctx.beginPath();
      ctx.roundRect(x, y, Math.max(h, w * k), h, h / 2);
      ctx.fill();
    }
  }

  drawAim(spot, dir) {
    const { ctx, state, time } = this;
    if (state.phase !== 'aim' && state.phase !== 'target') return;
    const x = spot.dir * spot.crew.x;
    const unit = Math.max(1, 0.62 / this.zoom);
    const bounce = Math.abs(Math.sin(time * 4)) * 6;
    ctx.save();
    ctx.translate(x, spot.y - 108 - 10 / this.zoom - bounce);
    ctx.scale(unit, unit);
    ctx.fillStyle = '#ffe14a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-9, -9);
    ctx.lineTo(9, -9);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (state.phase !== 'aim' || !this.shownAim) return;

    const { angle, power, weaponId } = this.shownAim;
    if (state.turn.shooterId === this.meId) {
      if (spot.module.smoked) return;
      const launch = launchState({ x, y: spot.y, dir, weapon: WEAPONS[weaponId], angle, power, scale: spot.scale });
      const dots = previewDots(launch);
      dots.forEach((d, i) => {
        const r = Math.max(4.3 - i * 0.16, (3.1 - i * 0.09) / this.zoom);
        ctx.globalAlpha = 1 - (i / dots.length) * 0.55;
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(d.x, d.y, r + Math.max(1.5, 1.1 / this.zoom), 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(d.x, d.y, r, 0, TAU);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    } else {
      // Everyone else sees where the launcher points and how hard, but no arc.
      ctx.save();
      ctx.translate(x, spot.y - 26);
      ctx.scale(dir, 1);
      ctx.rotate((-angle * Math.PI) / 180);
      const len = 26 + power * 0.55;
      ctx.lineCap = 'round';
      for (const [width, color] of [[11, INK], [6.5, power > 75 ? '#ff5a3c' : power > 45 ? '#ffc52e' : '#5ed13c']]) {
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(36, 0);
        ctx.lineTo(36 + len, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawProjectiles() {
    const { shot } = this.state;
    if (!shot) return;
    const { ctx } = this;
    const t = this.shotTime;
    const dir = shot.duel.attacker === shot.duel.right ? -1 : 1;
    const bump = Math.max(1, 0.5 / this.cam.zoom);
    for (const track of shot.result.tracks) {
      const first = track.points[0][0];
      if (t < first) continue;
      const p = along(track.points, t);
      if (p.done) continue;
      ctx.lineCap = 'round';
      for (let i = 1; i <= 7; i++) {
        const a = along(track.points, Math.max(first, t - i * 0.028));
        ctx.globalAlpha = 0.42 * (1 - i / 8);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(a.x, a.y, (7 - i * 0.7) * bump, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(bump, bump);
      drawProjectile(ctx, shot.weaponId, { heading: Math.atan2(p.vy, p.vx), t, dir, child: track.child });
      ctx.restore();
    }
    for (const e of shot.result.events) {
      if (e.type !== 'vortex' || t < e.t || t > e.t + e.seconds) continue;
      const k = (t - e.t) / e.seconds;
      ctx.save();
      ctx.translate(e.x, e.y);
      for (let arm = 0; arm < 4; arm++) {
        ctx.beginPath();
        for (let i = 0; i <= 22; i++) {
          const q = i / 22;
          const a = arm * (TAU / 4) + q * 3.4 + t * 9;
          const r = e.radius * q * (0.6 + 0.4 * (1 - k));
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.72);
        }
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#3b1f8f88';
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.strokeStyle = arm % 2 ? '#c9b0ff' : '#7c4dff';
        ctx.stroke();
      }
      ctx.fillStyle = '#1b0f45';
      ctx.beginPath();
      ctx.arc(0, 0, 15 + Math.sin(t * 20) * 2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  /** Points at a shot that has gone above the top of the frame. */
  drawOffscreenMarker(view) {
    if (!this.focus) return;
    const { cam } = view;
    const y = (this.focus.y - cam.y) * cam.zoom + view.cy;
    if (y > this.insets.top + 4) return;
    const x = clamp((this.focus.x - cam.x) * cam.zoom + this.w / 2, 24, this.w - 24);
    const { ctx } = this;
    ctx.fillStyle = '#ffe14a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, this.insets.top + 6);
    ctx.lineTo(x - 11, this.insets.top + 24);
    ctx.lineTo(x + 11, this.insets.top + 24);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }

  drawLabels(view, slide) {
    if (this.pan) return;
    const { ctx, state } = this;
    const { cam } = view;
    const size = clamp(15 * cam.zoom, 11, 17);
    ctx.font = `600 ${size}px "Fredoka Variable", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const side of ['left', 'right']) {
      const raft = this.raftIn(state.battle, this.duel[side]);
      if (!raft) continue;
      const { dir, cx } = placement(side, raft.width);
      for (const m of raft.modules) {
        const p = this.playersById.get(m.playerId);
        if (!p) continue;
        const room = WORLD.MODULE_W * cam.zoom - 6;
        let name = p.name;
        while (name.length > 3 && ctx.measureText(name).width + 14 > room) name = `${name.slice(0, -2)}…`;
        const w = ctx.measureText(name).width + 14;
        const enter = side === 'right' ? (1 - ease(this.enter)) * 620 : 0;
        const x = (cx + enter + dir * m.ox - cam.x - slide) * cam.zoom + view.w / 2;
        const y = Math.min((34 - cam.y) * cam.zoom + view.cy, view.h - this.insets.bottom - size);
        ctx.fillStyle = state.mode === 'clash' ? TEAM_COLOR[side] : THEMES[m.theme].color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y - size * 0.78, w, size * 1.56, size);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(name, x, y + 0.5);
      }
    }
  }

  /**
   * On a narrow screen the whole duel only fits at a small scale, so the empty
   * sky holds two close-ups: the launcher you are aiming and who you aim at.
   */
  drawCloseUps() {
    const { state, ctx } = this;
    if (this.pan || this.playing || state.phase !== 'aim' || this.view !== 'auto' || this.cam.zoom > CLOSE_UP_ZOOM || this.w > this.h) return;
    const spot = this.shooterSpot();
    const enemy = this.raftIn(state.battle, spot && (this.duel.left === spot.raft.id ? this.duel.right : this.duel.left));
    const tall = this.usableHeight();
    if (!spot || !enemy || tall < 230) return;
    const pad = 8;
    const w = Math.min(230, (this.w - pad * 3) / 2);
    const h = Math.min(tall * 0.38, w * 1.05);
    const y = this.insets.top + pad;
    const shooterLeft = spot.dir === 1;
    const zoom = Math.max(w / 300, this.cam.zoom * 1.35);
    const enemyZoom = Math.min(w / (enemy.width + 34), h / 262);
    const ground = (z) => 18 - h / 2 / z;
    const own = { x: spot.cx + spot.dir * (spot.module.ox + 58), y: spot.y > -60 ? ground(zoom) : spot.y - 34, zoom };
    const enemyCx = placement(shooterLeft ? 'right' : 'left', enemy.width).cx;
    const views = [
      { x: shooterLeft ? pad : this.w - pad - w, cam: own, color: '#ffe14a' },
      { x: shooterLeft ? this.w - pad - w : pad, cam: { x: enemyCx, y: ground(enemyZoom), zoom: enemyZoom }, color: '#ff5a3c' },
    ];
    // A long squad raft gains nothing from a small window; the zoom button covers it.
    if (enemyZoom < this.cam.zoom * 1.25) views.pop();
    for (const v of views) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(v.x, y, w, h, 12);
      ctx.clip();
      this.drawView({ x: v.x, y, w, h, cy: y + h / 2, cam: v.cam }, 0, true);
      ctx.restore();
      ctx.beginPath();
      ctx.roundRect(v.x, y, w, h, 12);
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = v.color;
      ctx.stroke();
    }
  }
}
