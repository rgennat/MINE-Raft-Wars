import { CREW, PHYSICS, WORLD } from '../../shared/constants.js';
import { launchState, placement, rangeScale } from '../../shared/ballistics.js';
import { raftLayout } from '../../shared/rafts.js';
import { WEAPONS } from '../../shared/weapons.js';

const { DT } = PHYSICS;
const COVER_KINDS = new Set(['front', 'upper', 'tower']);
const SHIELD = { damage: 0.55, knock: 0.6 };
const TORPEDO_Y = -5;
const DIVE_Y = 12;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const r1 = (v) => Math.round(v * 10) / 10;
const r3 = (v) => Math.round(v * 1000) / 1000;

const touches = (p, b) => p.x + p.r > b.x0 && p.x - p.r < b.x1 && p.y + p.r > b.y0 && p.y - p.r < b.y1;

/** Does the segment a-b cross the box? (slab test) */
function crosses(ax, ay, bx, by, b) {
  let lo = 0;
  let hi = 1;
  for (const [from, delta, min, max] of [
    [ax, bx - ax, b.x0, b.x1],
    [ay, by - ay, b.y0, b.y1],
  ]) {
    if (Math.abs(delta) < 1e-9) {
      if (from < min || from > max) return false;
      continue;
    }
    const t0 = (min - from) / delta;
    const t1 = (max - from) / delta;
    lo = Math.max(lo, Math.min(t0, t1));
    hi = Math.min(hi, Math.max(t0, t1));
    if (lo > hi) return false;
  }
  return true;
}

const flipX = (x) => (x === 0 ? 0 : -x);
const mirrorObstacle = (o) => ({ ...o, x: flipX(o.x), boxes: o.boxes.map((b) => ({ ...b, x0: flipX(b.x1), x1: flipX(b.x0) })) });

class ShotSim {
  constructor(battle, duel, shot) {
    this.battle = battle;
    this.shot = shot;
    this.weapon = WEAPONS[shot.weaponId];
    this.t = 0;
    this.events = [];
    this.tracks = [];
    this.projectiles = [];
    this.queue = [];
    this.pulls = [];

    const left = battle.rafts.find((r) => r.id === duel.left);
    const right = battle.rafts.find((r) => r.id === duel.right);
    this.scale = rangeScale(left.width, right.width);
    const attackerLeft = duel.attacker === 'left';
    this.own = attackerLeft ? left : right;
    this.enemy = attackerLeft ? right : left;
    // Everything is resolved as if the attacker were on the left, then flipped
    // back on the way out, so neither side can gain from floating-point luck.
    this.flip = !attackerLeft;
    this.ownPlace = placement('left', this.own.width);
    this.place = placement('right', this.enemy.width);
    this.obstacles = this.flip ? battle.obstacles.map(mirrorObstacle) : battle.obstacles;

    this.boxes = this.buildBoxes();
    this.surfaces = this.enemy.modules.flatMap((m) =>
      raftLayout(m.theme, m.tier).platforms.map((p) => ({ x0: m.ox + p.x0, x1: m.ox + p.x1, y: p.y, brace: p.brace })),
    );
    const half = this.enemy.width / 2;
    this.surfaces.push({ x0: -half, x1: half, y: WORLD.DECK_Y, brace: 1 });
    this.bodies = this.enemy.crew.filter((c) => c.alive).map((c) => ({ c, vx: 0, vy: 0, mode: 'idle', fellFrom: c.y, track: null }));
  }

  toWorld(localX) {
    return this.place.cx + this.place.dir * localX;
  }

  toLocal(worldX) {
    return (worldX - this.place.cx) * this.place.dir;
  }

  buildBoxes() {
    const boxes = [];
    const add = (kind, lx0, lx1, y0, y1, extra) => {
      const a = this.toWorld(lx0);
      const b = this.toWorld(lx1);
      boxes.push({ kind, x0: Math.min(a, b), x1: Math.max(a, b), y0, y1, ...extra });
    };
    for (const m of this.enemy.modules) {
      for (const part of raftLayout(m.theme, m.tier).parts) {
        if (!m.broken.includes(part.id)) add(part.kind, m.ox + part.x0, m.ox + part.x1, part.y0, part.y1, { module: m, partId: part.id });
      }
    }
    const half = this.enemy.width / 2;
    add('hull', -half, half, WORLD.DECK_Y, WORLD.WATER_Y);
    for (const o of this.obstacles) for (const b of o.boxes) boxes.push({ kind: 'obstacle', type: o.type, floats: o.floats, ...b });
    return boxes;
  }

  emit(type, data = {}) {
    this.events.push({ t: r3(this.t), type, ...data });
  }

  // --- projectiles ---------------------------------------------------------

  spawn(state, extra = {}) {
    const p = {
      id: this.tracks.length,
      ...state,
      r: this.weapon.radius,
      power: 1,
      bounces: this.weapon.bounces,
      crewPierces: this.weapon.piercesCrew ?? 0,
      splits: Boolean(this.weapon.split),
      age: 0,
      passed: new Set(),
      alive: true,
      ...extra,
    };
    this.tracks.push({ id: p.id, child: Boolean(extra.child), points: [] });
    this.projectiles.push(p);
    this.key(p);
    return p;
  }

  key(p) {
    this.tracks[p.id].points.push([r3(this.t), r1(p.x), r1(p.y)]);
  }

  launch() {
    const { weapon, shot } = this;
    const shooter = this.own.crew.find((c) => c.id === shot.crewId);
    const from = { x: this.ownPlace.cx + this.ownPlace.dir * shooter.x, y: shooter.y, dir: this.ownPlace.dir };
    const fire = (angle) => {
      const state = launchState({ ...from, weapon, angle, power: shot.power, scale: this.scale });
      this.emit('launch', { x: r1(state.x), y: r1(state.y), angle: r1(angle), dir: from.dir });
      this.spawn(state);
    };
    if (!weapon.volley) return fire(shot.angle);
    const { count, interval, spread } = weapon.volley;
    for (let i = 0; i < count; i++) {
      this.queue.push({ at: i * interval, run: () => fire(shot.angle + (i - (count - 1) / 2) * spread) });
    }
  }

  stepProjectile(p) {
    p.age += DT;
    if (p.skim) return this.stepSkim(p);

    const prevX = p.x;
    const prevY = p.y;
    p.x += p.vx * DT;
    p.y += p.vy * DT + 0.5 * p.g * DT * DT;
    p.vy += p.g * DT;

    if (p.splits && this.shouldSplit(p)) return this.split(p);

    for (const b of this.bodies) {
      if (!b.c.alive || p.passed.has(b)) continue;
      const x = this.toWorld(b.c.x);
      if (touches(p, { x0: x - CREW.HALF_W, x1: x + CREW.HALF_W, y0: b.c.y - CREW.HEIGHT, y1: b.c.y })) {
        this.hitCrew(p, b);
        if (!p.alive || p.passed.has(b)) return;
      }
    }

    for (const box of this.boxes) {
      if (p.passed.has(box) || !touches(p, box)) continue;
      if (box.kind === 'tower' && this.bodies.some((b) => b.c.alive && p.y > b.c.y - CREW.HEIGHT && this.inFrontOf(b, box))) continue;
      const fromTop = prevY + p.r <= box.y0 + 1.5;
      this.hitBox(p, box, fromTop, prevX, prevY);
      return;
    }

    if (p.y >= WORLD.WATER_Y) this.hitWater(p);
    else if (Math.abs(p.x) > 6000) this.end(p);
  }

  shouldSplit(p) {
    if (this.shot.splitAt != null) return p.age >= this.shot.splitAt;
    return p.age >= 0.25 && p.vy >= 0;
  }

  split(p) {
    const { count, spread } = this.weapon.split;
    this.emit('split', { x: r1(p.x), y: r1(p.y) });
    this.end(p);
    for (let i = 0; i < count; i++) {
      this.spawn({ x: p.x, y: p.y, vx: p.vx + (i - (count - 1) / 2) * spread * this.scale, vy: p.vy, g: p.g }, { splits: false, child: true, r: p.r * 0.75 });
    }
  }

  hitCrew(p, body) {
    const w = this.weapon;
    if (w.bonks && p.bounces > 0) {
      this.damage(body, w.direct, 'direct');
      p.passed.add(body);
      this.bounce(p, 'top');
      return;
    }
    if (p.crewPierces > 0) {
      p.crewPierces -= 1;
      this.damage(body, w.direct * p.power, 'direct');
      this.knockAlong(body, p, w.knock);
      this.emit('pierce', { x: r1(p.x), y: r1(p.y), through: 'crew' });
      p.power *= w.crewPierceKeep;
      p.passed.add(body);
      this.key(p);
      return;
    }
    this.goOff(p, body);
  }

  hitBox(p, box, fromTop, prevX, prevY) {
    const w = this.weapon;
    if (w.crushesUpper && box.kind === 'upper') {
      box.module.broken.push(box.partId);
      this.boxes = this.boxes.filter((b) => b !== box);
      p.vx *= 0.85;
      this.emit('crush', { x: r1(p.x), y: r1(p.y), playerId: box.module.playerId, part: box.partId });
      this.key(p);
      return;
    }
    if (w.piercesCover && box.kind === 'front') {
      p.passed.add(box);
      p.power *= w.pierceKeep;
      this.emit('pierce', { x: r1(p.x), y: r1(p.y), through: 'cover' });
      this.key(p);
      return;
    }
    if (p.bounces > 0) {
      if (w.vaultsCover && !fromTop && COVER_KINDS.has(box.kind)) {
        p.passed.add(box);
        this.bounce(p, 'vault', Math.max(20, p.y - box.y0 + 24));
        return;
      }
      p.x = prevX;
      p.y = fromTop ? box.y0 - p.r - 0.1 : prevY;
      this.bounce(p, fromTop ? 'top' : 'side');
      return;
    }
    if (fromTop) p.y = box.y0 - p.r;
    this.goOff(p, null, box);
  }

  bounce(p, kind, clearance) {
    const w = this.weapon;
    p.bounces -= 1;
    if (kind === 'vault') {
      p.vy = -Math.sqrt(2 * p.g * clearance);
      p.vx *= 0.55;
    } else if (kind === 'top') {
      p.vy = -Math.max(Math.abs(p.vy) * w.restitution, 70);
      p.vx *= w.bounceKeep;
    } else {
      p.vx *= -0.35;
    }
    p.power *= w.bounceDamage ?? 1;
    this.emit('bounce', { x: r1(p.x), y: r1(p.y) });
    this.key(p);
  }

  hitWater(p) {
    p.y = WORLD.WATER_Y;
    this.emit('splash', { x: r1(p.x), size: this.weapon.blast ? 1.4 : 1 });
    const front = this.toWorld(this.enemy.width / 2);
    if (this.weapon.skim && (front - p.x) * -this.place.dir > 0) {
      p.skim = { left: this.weapon.skim.range * this.scale, ramped: new Set() };
      p.vx = -this.place.dir * this.weapon.skim.speed;
      this.emit('skim', { x: r1(p.x) });
      this.key(p);
      return;
    }
    this.end(p);
  }

  /** Torpedoes run just under the surface: beneath floating obstacles, up and over sandbars. */
  stepSkim(p) {
    p.x += p.vx * DT;
    p.skim.left -= Math.abs(p.vx) * DT;
    p.y = TORPEDO_Y;
    for (const o of this.obstacles) {
      const { x0, x1, y0 } = o.boxes[0];
      const reach = 26;
      if (p.x < x0 - reach || p.x > x1 + reach) continue;
      const along = (p.x - x0 + reach) / (x1 - x0 + reach * 2);
      const hump = Math.sin(Math.PI * along);
      p.y = o.floats ? TORPEDO_Y + (DIVE_Y - TORPEDO_Y) * hump : TORPEDO_Y + (y0 - 14) * Math.min(1, hump * 1.6);
      if (!o.floats && !p.skim.ramped.has(o)) {
        p.skim.ramped.add(o);
        p.power *= this.weapon.skim.rampKeep;
        this.emit('ramp', { x: r1(p.x) });
      }
    }
    const front = this.toWorld(this.enemy.width / 2);
    if ((front - p.x) * -this.place.dir <= p.r) {
      p.x = front;
      this.emit('torpedo', { x: r1(p.x) });
      return this.goOff(p, null, { kind: 'hull' });
    }
    if (p.skim.left <= 0) {
      this.emit('splash', { x: r1(p.x), size: 0.8 });
      this.end(p);
    }
  }

  end(p) {
    if (!p.alive) return;
    this.key(p);
    p.alive = false;
  }

  // --- impacts -------------------------------------------------------------

  /** The projectile has reached its final contact. */
  goOff(p, body, box) {
    const w = this.weapon;
    this.end(p);
    const at = { x: p.x, y: p.y, power: p.power };
    if (w.vortex) return this.startVortex(p, at, body);
    this.blast(p, at, body, box);
  }

  blast(p, at, body, box) {
    const w = this.weapon;
    this.emit('impact', { x: r1(at.x), y: r1(at.y), radius: w.blast, on: body ? 'crew' : (box?.type ?? box?.kind ?? 'air') });
    if (body?.c.alive) {
      this.damage(body, w.direct * at.power, 'direct');
      this.knockAlong(body, p, w.knock * at.power);
    }
    const caught = body ? [body] : [];
    if (w.blast) {
      for (const b of this.bodies) {
        if (b === body || !b.c.alive) continue;
        const reach = this.blastFalloff(at, b);
        if (!reach) continue;
        caught.push(b);
        this.damage(b, w.splash * reach.damage * at.power, 'splash');
        const dx = b.c.x - this.toLocal(at.x);
        const knock = w.knock * reach.knock * at.power * this.brace(b);
        b.vx += knock * clamp(dx / 28, -1, 1);
        this.lift(b, knock * w.lift);
      }
    }
    if (w.zone) this.addZone(at);
    if (w.smoke) this.addSmoke(at);
    if (w.bubble) for (const b of caught) this.trap(b);
    if (w.scorch) this.queueScorch(at);
  }

  /** Distance falloff and cover shielding for one crew member, or null if out of range. */
  blastFalloff(at, b) {
    const w = this.weapon;
    const cx = this.toWorld(b.c.x);
    const cy = b.c.y - CREW.HEIGHT / 2;
    const dx = Math.max(0, Math.abs(cx - at.x) - CREW.HALF_W);
    const dy = Math.max(0, Math.abs(cy - at.y) - CREW.HEIGHT / 2);
    const d = Math.hypot(dx, dy);
    if (d >= w.blast) return null;
    const f = 1 - (1 - w.edge) * (d / w.blast);
    const shielded = !w.underCover && this.boxes.some((box) => COVER_KINDS.has(box.kind) && !this.inFrontOf(b, box) && crosses(at.x, at.y, cx, cy, box));
    return shielded ? { damage: f * SHIELD.damage, knock: f * SHIELD.knock } : { damage: f, knock: f };
  }

  /** Deck crew pushed back to a tower stand in front of it, not inside it. */
  inFrontOf(body, box) {
    if (box.kind !== 'tower' || body.c.y <= box.y0 + 1) return false;
    const x = this.toWorld(body.c.x);
    return x + CREW.HALF_W > box.x0 && x - CREW.HALF_W < box.x1;
  }

  damage(body, amount, cause) {
    const c = body.c;
    if (!c.alive) return;
    const damage = Math.min(c.hp, Math.max(1, Math.round(amount)));
    c.hp -= damage;
    this.emit('hit', { cause, raftId: this.enemy.id, crewId: c.id, damage, hp: c.hp });
    if (c.hp <= 0) this.knockOut(body, 'ko', cause);
  }

  knockOut(body, how, cause) {
    body.c.alive = false;
    body.c.out = how;
    this.emit(how, { cause, raftId: this.enemy.id, crewId: body.c.id, x: r1(this.toWorld(body.c.x)) });
  }

  /** Tower rails absorb part of a knock; anyone already airborne gets no help. */
  brace(body) {
    if (body.mode === 'air') return 1;
    return this.surfaceUnder(body.c.x, body.c.y)?.brace ?? 1;
  }

  knockAlong(body, p, fullKnock) {
    if (!fullKnock) return;
    // Headshots tip crew over; hits at the feet barely shift them.
    const height = clamp((body.c.y - p.y) / CREW.HEIGHT, 0, 1);
    const knock = fullKnock * this.brace(body) * (0.8 + 0.4 * height);
    const speed = Math.hypot(p.vx, p.vy) || 1;
    const flat = 0.65 + 0.35 * (Math.abs(p.vx) / speed);
    body.vx += Math.sign(p.vx || -this.place.dir) * this.place.dir * knock * flat;
    this.lift(body, knock * this.weapon.lift);
  }

  lift(body, vy) {
    if (body.mode === 'bubble') return;
    if (vy > 0) {
      body.vy = Math.min(body.vy, 0) - vy;
      if (body.mode !== 'air') body.fellFrom = body.c.y;
      body.mode = 'air';
    } else if (body.mode === 'idle') body.mode = 'slide';
  }

  surfaceUnder(localX, y) {
    let best = null;
    for (const s of this.surfaces) {
      if (localX < s.x0 || localX > s.x1 || s.y < y - 1) continue;
      if (!best || s.y < best.y) best = s;
    }
    return best;
  }

  addZone(at) {
    const x = this.toLocal(at.x);
    const half = this.enemy.width / 2;
    if (Math.abs(x) > half + 12) return;
    const surface = this.surfaceUnder(clamp(x, -half, half), at.y - this.weapon.radius) ?? this.surfaces.at(-1);
    const { type, radius, ticks, damage } = this.weapon.zone;
    const zone = { id: ++this.battle.zoneSeq, type, x: r1(clamp(x, -half, half)), y: surface.y, r: radius, ticks, damage, by: this.shot.playerId };
    this.enemy.zones.push(zone);
    this.emit('zone', { raftId: this.enemy.id, zone: { ...zone } });
  }

  addSmoke(at) {
    const x = this.toLocal(at.x);
    const playerIds = [];
    for (const m of this.enemy.modules) {
      if (Math.abs(x - m.ox) > WORLD.MODULE_W / 2 + 40) continue;
      if (Math.abs(x - m.ox) > this.weapon.smoke.radius && this.enemy.modules.length > 1) continue;
      m.smoked = true;
      playerIds.push(m.playerId);
    }
    if (playerIds.length) this.emit('smoke', { x: r1(at.x), y: r1(at.y), raftId: this.enemy.id, playerIds });
  }

  trap(body) {
    if (!body.c.alive) return;
    const { seconds, rise, drift } = this.weapon.bubble;
    const half = this.enemy.width / 2;
    const toward = body.c.x > 0 && half - body.c.x < half + body.c.x ? 1 : -1;
    body.mode = 'bubble';
    body.vx = (toward * drift * this.brace(body)) / seconds;
    body.vy = -rise / seconds;
    this.emit('bubble', { crewId: body.c.id, raftId: this.enemy.id, seconds });
    this.queue.push({
      at: this.t + seconds,
      run: () => {
        body.mode = 'air';
        body.vy = 0;
        body.fellFrom = -Infinity;
        this.emit('bubble_pop', { crewId: body.c.id, raftId: this.enemy.id });
      },
    });
  }

  startVortex(p, at, body) {
    const { seconds, radius } = this.weapon.vortex;
    this.emit('vortex', { x: r1(at.x), y: r1(at.y), radius, seconds });
    // The centre stays over the deck, so the pull alone can't drag crew into the water.
    const inside = this.enemy.width / 2 - 12;
    const pull = { x: clamp(this.toLocal(at.x), -inside, inside), at };
    this.pulls.push(pull);
    if (body) this.damage(body, this.weapon.direct, 'direct');
    this.queue.push({
      at: this.t + seconds,
      run: () => {
        this.pulls = this.pulls.filter((v) => v !== pull);
        this.blast(p, at, null, { kind: 'vortex' });
      },
    });
  }

  applyPull(body) {
    const { radius, pull, maxSpeed } = this.weapon.vortex;
    for (const v of this.pulls) {
      const dx = v.x - body.c.x;
      const dy = v.at.y - (body.c.y - CREW.HEIGHT / 2);
      if (Math.hypot(dx, dy) > radius) continue;
      if (Math.abs(dx) < 8) {
        body.vx *= 0.8;
        continue;
      }
      body.vx = clamp(body.vx + Math.sign(dx) * pull * DT, -maxSpeed, maxSpeed);
      if (body.mode === 'idle') body.mode = 'slide';
      body.pulled = true;
    }
  }

  queueScorch(at) {
    const { delay, damage, perExtraCrew } = this.weapon.scorch;
    this.queue.push({
      at: this.t + delay,
      run: () => {
        const caught = this.bodies.filter((b) => b.c.alive && this.blastFalloff(at, b));
        if (!caught.length) return;
        this.emit('scorch', { x: r1(at.x), y: r1(at.y), radius: this.weapon.blast, count: caught.length });
        for (const b of caught) this.damage(b, damage + perExtraCrew * (caught.length - 1), 'scorch');
      },
    });
  }

  // --- crew ----------------------------------------------------------------

  stepBody(b) {
    const c = b.c;
    if (b.mode === 'gone') return;
    b.pulled = false;
    if (this.pulls.length && c.alive) this.applyPull(b);
    if (b.mode === 'idle') return;
    b.track ??= [[r3(this.t), r1(c.x), r1(c.y)]];

    if (b.mode === 'bubble') {
      c.x += b.vx * DT;
      c.y += b.vy * DT;
      return;
    }

    if (b.mode === 'slide') {
      const surface = this.surfaceUnder(c.x, c.y);
      if (!surface || surface.y > c.y + 1) {
        b.mode = 'air';
        b.vy = 0;
        b.fellFrom = c.y;
        return;
      }
      if (!b.pulled) {
        const slick = this.enemy.zones.some((z) => z.type === 'acid' && Math.abs(c.x - z.x) <= z.r && Math.abs(c.y - z.y) < 20);
        const decel = PHYSICS.DECK_FRICTION * (slick ? PHYSICS.SLIME_FRICTION : 1) * DT;
        b.vx = Math.abs(b.vx) <= decel ? 0 : b.vx - Math.sign(b.vx) * decel;
      }
      c.x += b.vx * DT;
      if (b.vx === 0) this.rest(b);
      return;
    }

    const prevY = c.y;
    c.x += b.vx * DT;
    c.y += b.vy * DT;
    b.vy += PHYSICS.CREW_GRAVITY * DT;
    if (b.vy > 0) {
      const surface = this.surfaceUnder(c.x, prevY);
      if (surface && prevY <= surface.y + 0.01 && c.y >= surface.y) {
        c.y = surface.y;
        b.vy = 0;
        b.vx *= PHYSICS.LANDING_KEEP;
        b.mode = 'slide';
        this.emit('land', { crewId: c.id, raftId: this.enemy.id });
        if (c.alive && surface.y - b.fellFrom > PHYSICS.FALL_HEIGHT && Number.isFinite(b.fellFrom)) this.damage(b, PHYSICS.FALL_DAMAGE, 'fall');
        return;
      }
    }
    if (c.y > WORLD.WATER_Y + 14) {
      this.emit('splash', { x: r1(this.toWorld(c.x)), size: 2 });
      if (c.alive) {
        c.hp = 0;
        this.knockOut(b, 'overboard', this.weapon.id);
      }
      this.keyBody(b);
      b.mode = 'gone';
    }
  }

  rest(b) {
    b.mode = 'idle';
    b.vx = 0;
    b.c.x = r1(b.c.x);
    this.keyBody(b);
  }

  keyBody(b) {
    b.track.push([r3(this.t), r1(b.c.x), r1(b.c.y)]);
  }

  flipOutput() {
    for (const track of this.tracks) for (const point of track.points) point[1] = flipX(point[1]);
    for (const e of this.events) {
      if ('x' in e) e.x = flipX(e.x);
      if ('dir' in e) e.dir = -e.dir;
    }
  }

  // --- main loop -----------------------------------------------------------

  run() {
    this.launch();
    for (let step = 1; this.t < PHYSICS.MAX_SHOT_SECONDS; step++) {
      if (this.queue.length) {
        const due = this.queue.filter((q) => q.at <= this.t + 1e-9);
        if (due.length) {
          this.queue = this.queue.filter((q) => !due.includes(q));
          for (const q of due) q.run();
        }
      }
      this.t = step * DT;
      const flying = this.projectiles;
      for (const p of flying) if (p.alive) this.stepProjectile(p);
      this.projectiles = this.projectiles.filter((p) => p.alive);
      for (const b of this.bodies) this.stepBody(b);
      if (step % PHYSICS.KEYFRAME_EVERY === 0) {
        for (const p of this.projectiles) this.key(p);
        for (const b of this.bodies) if (b.mode !== 'idle' && b.mode !== 'gone' && b.track) this.keyBody(b);
      }
      const busy = this.projectiles.length || this.queue.length || this.bodies.some((b) => b.mode !== 'idle' && b.mode !== 'gone');
      if (!busy) break;
    }
    if (this.flip) this.flipOutput();
    return {
      weaponId: this.weapon.id,
      duration: r3(this.t),
      scale: this.scale,
      tracks: this.tracks,
      crewTracks: Object.fromEntries(this.bodies.filter((b) => b.track).map((b) => [b.c.id, b.track])),
      events: this.events,
    };
  }
}

/**
 * Resolve one shot. Nothing random happens in here: the same battle and the
 * same input always give the same result. The input battle is left untouched.
 *
 * duel: { left, right, attacker } from duelFor()
 * shot: { playerId, crewId, weaponId, angle, power, splitAt? }
 */
export function simulateShot(battle, duel, shot) {
  const after = structuredClone(battle);
  const sim = new ShotSim(after, duel, shot);
  const result = sim.run();
  return { result, after };
}
