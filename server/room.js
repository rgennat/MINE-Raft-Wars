import { randomBytes, randomUUID } from 'node:crypto';
import { ECONOMY, MODES, ROOM, TIMING } from '../shared/constants.js';
import { MAX_TIER } from '../shared/rafts.js';
import { THEMES, THEME_IDS } from '../shared/themes.js';
import { WEAPONS, arsenalFor } from '../shared/weapons.js';
import { abandonRaft, createBattle, moduleOf, nextShooter, playerAlive, raftAlive, raftOf, tickZones } from './sim/battle.js';
import { simulateShot } from './sim/simulateShot.js';
import { cleanAim, cleanName, isId, isObject } from './validate.js';

const ok = (extra = {}) => ({ ok: true, ...extra });
const fail = (error) => ({ ok: false, error });
const secret = () => randomBytes(24).toString('base64url');

const SHOT_LEAD_MS = 150;
const SPLIT_LAG_S = 0.35;
const SPLIT_MIN_S = 0.15;

const newStats = () => ({ shots: 0, hits: 0, damage: 0, overboards: 0, knockouts: 0 });
const newEarnings = () => ({ damage: 0, overboards: 0, knockouts: 0, win: 0, pay: 0, total: 0 });

function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * One private game. All rules live here; the socket layer only passes messages.
 *
 * Phases: lobby -> intro -> (target ->) aim -> shot -> ... -> round_end -> shop
 * -> intro ... -> match_end -> lobby. `waiting` holds a match that is short of
 * players until somebody comes back.
 */
export class Room {
  constructor(code, { timing = TIMING, rng = Math.random, now = Date.now, send = () => {}, onEmpty = () => {} } = {}) {
    this.code = code;
    this.timing = timing;
    this.rng = rng;
    this.now = now;
    this.send = send;
    this.onEmpty = onEmpty;
    this.players = new Map();
    this.timers = new Map();
    this.phase = 'lobby';
    this.phaseEndsAt = null;
    this.mode = 'ffa';
    this.roundTarget = ROOM.DEFAULT_ROUND_TARGET;
    this.allowDuplicates = false;
    this.hostId = null;
    this.hostToken = null;
    this.emptySince = now();
    this.pausedAt = null;
    this.turnSeq = 0;
    this.shotSeq = 0;
    this.notice = null;
    this.noticeSeq = 0;
    this.resetMatch();
  }

  resetMatch() {
    this.round = 0;
    this.battle = null;
    this.turn = null;
    this.shot = null;
    this.order = [];
    this.nextIndex = 0;
    this.teamTurn = null;
    this.teamWins = { left: 0, right: 0 };
    this.lastRound = null;
    this.matchWinner = null;
    for (const p of this.players.values()) this.resetProgress(p);
  }

  resetProgress(p) {
    Object.assign(p, { cash: 0, earned: 0, tier: 0, ammo: {}, wins: 0, ready: false, inRound: false, stats: newStats(), earnings: newEarnings() });
  }

  // --- timers --------------------------------------------------------------

  schedule(name, ms, fn) {
    this.cancel(name);
    const timer = setTimeout(() => {
      this.timers.delete(name);
      fn();
    }, Math.max(0, ms));
    timer.unref?.();
    this.timers.set(name, timer);
  }

  cancel(name) {
    clearTimeout(this.timers.get(name));
    this.timers.delete(name);
  }

  setPhase(phase, ms, next) {
    this.phase = phase;
    this.phaseEndsAt = ms == null ? null : this.now() + ms;
    this.phaseNext = next ?? null;
    this.armPhase();
  }

  armPhase() {
    this.cancel('phase');
    if (this.phaseEndsAt == null || !this.phaseNext || this.pausedAt) return;
    this.schedule('phase', this.phaseEndsAt - this.now(), this.phaseNext);
  }

  /** With nobody watching, a match freezes until someone reconnects. */
  pause() {
    if (this.pausedAt) return;
    this.pausedAt = this.now();
    this.cancel('phase');
  }

  resume() {
    if (!this.pausedAt) return;
    const gap = this.now() - this.pausedAt;
    this.pausedAt = null;
    if (this.phaseEndsAt != null) this.phaseEndsAt += gap;
    if (this.turn) this.turn.fullEndsAt += gap;
    if (this.shot) this.shot.startedAt += gap;
    this.armPhase();
  }

  dispose() {
    for (const name of [...this.timers.keys()]) this.cancel(name);
  }

  // --- lookups -------------------------------------------------------------

  get seated() {
    return [...this.players.values()].filter((p) => !p.left);
  }

  get online() {
    return this.seated.filter((p) => p.connected);
  }

  get inMatch() {
    return this.phase !== 'lobby' && this.phase !== 'match_end';
  }

  bySession(sessionId) {
    return isId(sessionId) ? this.seated.find((p) => p.sessionId === sessionId) : undefined;
  }

  themeTaken(theme, exceptId) {
    return !this.allowDuplicates && this.seated.some((p) => p.id !== exceptId && p.theme === theme);
  }

  freeTheme() {
    const free = THEME_IDS.filter((t) => !this.seated.some((p) => p.theme === t));
    const pool = free.length ? free : THEME_IDS;
    return pool[Math.floor(this.rng() * pool.length)];
  }

  uniqueName(name, exceptId) {
    const used = new Set(this.seated.filter((p) => p.id !== exceptId).map((p) => p.name.toLowerCase()));
    if (!used.has(name.toLowerCase())) return name;
    for (let n = 2; ; n++) {
      const next = `${[...name].slice(0, ROOM.NAME_MAX - 2).join('').trim()} ${n}`;
      if (!used.has(next.toLowerCase())) return next;
    }
  }

  smallerTeam() {
    const count = (team) => this.seated.filter((p) => p.team === team).length;
    return count('right') < count('left') ? 'right' : 'left';
  }

  // --- joining and leaving -------------------------------------------------

  join({ name, theme } = {}) {
    if (this.seated.length >= ROOM.MAX_PLAYERS) return fail('This room is full (9 players).');
    const clean = cleanName(name);
    if (!clean) return fail('Enter a name first.');
    const player = {
      id: randomUUID().slice(0, 8),
      sessionId: secret(),
      name: this.uniqueName(clean),
      theme: THEMES[theme] && !this.themeTaken(theme) ? theme : this.freeTheme(),
      team: this.smallerTeam(),
      connected: false,
      socketId: null,
      benched: false,
      left: false,
      offlineTurns: 0,
    };
    this.resetProgress(player);
    if (this.inMatch) player.cash = player.earned = this.catchUpCash();
    this.players.set(player.id, player);
    if (!this.hostId) this.makeHost(player);
    return ok({ player });
  }

  /** Someone joining late starts with what the lowest earner has made so far. */
  catchUpCash() {
    const earned = this.seated.filter((p) => p.inRound).map((p) => p.earned);
    return earned.length ? Math.min(...earned) : 0;
  }

  connect(player, socketId) {
    const previous = player.connected ? player.socketId : null;
    player.connected = true;
    player.socketId = socketId;
    player.benched = false;
    player.offlineTurns = 0;
    this.emptySince = null;
    this.cancel(`seat:${player.id}`);
    this.cancel(`forfeit:${player.id}`);
    if (player.id === this.hostId) this.cancel('host');
    this.resume();
    if (this.turn?.shooterId === player.id && this.phase !== 'shot' && this.phaseEndsAt < this.turn.fullEndsAt) {
      this.phaseEndsAt = this.turn.fullEndsAt;
      this.armPhase();
    }
    if (this.hostId && !this.players.get(this.hostId)?.connected && !this.timers.has('host')) this.watchHost();
    if (this.phase === 'waiting') this.startRound();
    this.broadcast();
    return previous === socketId ? null : previous;
  }

  disconnect(player, socketId) {
    if (player.socketId !== socketId || !player.connected) return;
    player.connected = false;
    player.socketId = null;
    if (!this.online.length) {
      this.emptySince = this.now();
      this.pause();
      return;
    }
    if (player.id === this.hostId) this.watchHost();
    if (this.phase === 'lobby') this.schedule(`seat:${player.id}`, this.timing.LOBBY_SEAT_MS, () => this.expireSeat(player));
    else this.schedule(`forfeit:${player.id}`, this.timing.FORFEIT_MS, () => this.forfeit(player));
    if (this.turn?.shooterId === player.id && this.phase !== 'shot') {
      this.phaseEndsAt = Math.min(this.phaseEndsAt, this.now() + this.timing.OFFLINE_TURN_MS);
      this.armPhase();
    }
    if (this.phase === 'shop') this.checkShopReady();
    this.broadcast();
  }

  expireSeat(player) {
    if (player.connected) return;
    if (!this.online.length || this.phase !== 'lobby') return;
    this.removePlayer(player);
  }

  forfeit(player) {
    if (player.connected || player.left) return;
    if (!this.online.length) {
      this.schedule(`forfeit:${player.id}`, this.timing.FORFEIT_MS, () => this.forfeit(player));
      return;
    }
    player.benched = true;
    this.say(`${player.name} has been away too long and sits out.`);
    this.dropFromRound(player);
    this.broadcast();
  }

  leave(player) {
    this.removePlayer(player);
    return ok();
  }

  removePlayer(player) {
    player.left = true;
    player.connected = false;
    player.sessionId = null;
    this.cancel(`seat:${player.id}`);
    this.cancel(`forfeit:${player.id}`);
    if (!this.seated.length) {
      this.dispose();
      this.onEmpty(this);
      return;
    }
    if (player.id === this.hostId) this.passHost();
    // During a round the raft stays on screen, empty, so keep its owner's name around.
    if (this.battle && player.inRound) {
      this.say(`${player.name} left the game.`);
      this.dropFromRound(player);
    } else this.players.delete(player.id);
    if (!this.online.length) {
      this.emptySince = this.now();
      this.pause();
    }
    if (this.phase === 'shop') this.checkShopReady();
    this.broadcast();
  }

  dropFromRound(player) {
    if (!this.battle || !player.inRound || !['intro', 'target', 'aim', 'shot'].includes(this.phase)) return;
    abandonRaft(this.battle, player.id);
    if (this.shot) {
      abandonRaft(this.shot.after, player.id);
      return;
    }
    if (this.phase === 'intro') {
      if (this.roundWinner()) this.finishRound();
      return;
    }
    if (this.turn.shooterId === player.id || this.turn.targetId === player.id || this.roundWinner()) this.nextTurn();
  }

  // --- host ----------------------------------------------------------------

  makeHost(player) {
    const old = this.players.get(this.hostId);
    this.hostId = player.id;
    this.hostToken = secret();
    this.cancel('host');
    if (old && old !== player) this.sendSession(old);
    this.sendSession(player);
  }

  watchHost() {
    this.schedule('host', this.timing.HOST_GRACE_MS, () => {
      if (this.players.get(this.hostId)?.connected || !this.online.length) return;
      this.passHost();
      this.broadcast();
    });
  }

  passHost() {
    const next = this.online.find((p) => p.id !== this.hostId) ?? this.seated.find((p) => p.id !== this.hostId);
    if (!next) return;
    this.makeHost(next);
    this.say(`${next.name} is now the host.`);
  }

  hostAction(player, payload) {
    if (!isObject(payload)) return fail('Bad request.');
    const { action, value, hostToken } = payload;
    if (player.id !== this.hostId || hostToken !== this.hostToken) return fail('Only the host can do that.');
    const lobbyOnly = ['mode', 'round_target', 'duplicates', 'team', 'shuffle_teams', 'start'];
    if (lobbyOnly.includes(action) && this.phase !== 'lobby') return fail('You can only change that in the lobby.');
    const result = this.runHostAction(action, value);
    if (result.ok) this.broadcast();
    return result;
  }

  runHostAction(action, value) {
    switch (action) {
      case 'mode':
        if (typeof value !== 'string' || !Object.hasOwn(MODES, value)) return fail('Unknown mode.');
        this.mode = value;
        return ok();
      case 'round_target':
        if (!ROOM.ROUND_TARGETS.includes(value)) return fail('Unknown round target.');
        this.roundTarget = value;
        return ok();
      case 'duplicates':
        if (typeof value !== 'boolean') return fail('Bad request.');
        this.allowDuplicates = value;
        if (!value) this.separateThemes();
        return ok();
      case 'team': {
        const p = isObject(value) && this.players.get(value.playerId);
        if (!p || p.left || !['left', 'right'].includes(value.team)) return fail('Bad request.');
        p.team = value.team;
        return ok();
      }
      case 'shuffle_teams':
        shuffled(this.seated, this.rng).forEach((p, i) => {
          p.team = i % 2 ? 'right' : 'left';
        });
        return ok();
      case 'start':
        return this.startMatch();
      case 'skip':
        if (this.phase !== 'target' && this.phase !== 'aim') return fail('There is no turn to skip.');
        this.say(`The host skipped ${this.players.get(this.turn.shooterId).name}.`);
        this.nextTurn();
        return ok();
      case 'transfer': {
        const p = this.players.get(value);
        if (!p || p.left || p.id === this.hostId) return fail('Pick another player.');
        if (!p.connected) return fail('That player is offline.');
        this.makeHost(p);
        this.say(`${p.name} is now the host.`);
        return ok();
      }
      case 'lobby':
        if (this.phase === 'lobby') return fail('Already in the lobby.');
        this.toLobby();
        return ok();
      default:
        return fail('Unknown action.');
    }
  }

  separateThemes() {
    const seen = new Set();
    for (const p of this.seated) {
      if (seen.has(p.theme)) p.theme = THEME_IDS.find((t) => !this.seated.some((q) => q.theme === t)) ?? p.theme;
      seen.add(p.theme);
    }
  }

  toLobby() {
    for (const p of [...this.players.values()]) {
      if (p.left) this.players.delete(p.id);
      else {
        p.benched = false;
        this.cancel(`forfeit:${p.id}`);
        if (!p.connected) this.schedule(`seat:${p.id}`, this.timing.LOBBY_SEAT_MS, () => this.expireSeat(p));
      }
    }
    this.resetMatch();
    this.setPhase('lobby');
  }

  // --- lobby ---------------------------------------------------------------

  updateMe(player, payload) {
    if (!isObject(payload)) return fail('Bad request.');
    if (this.phase !== 'lobby' && !(this.inMatch && !player.inRound)) return fail('You can only change that in the lobby.');
    const { name, theme, team } = payload;
    if (name !== undefined) {
      const clean = cleanName(name);
      if (!clean) return fail('Enter a name first.');
      player.name = this.uniqueName(clean, player.id);
    }
    if (theme !== undefined) {
      if (typeof theme !== 'string' || !Object.hasOwn(THEMES, theme)) return fail('Unknown theme.');
      if (this.themeTaken(theme, player.id)) return fail('Someone already picked that one.');
      if (theme !== player.theme) player.ammo = {};
      player.theme = theme;
    }
    if (team !== undefined) {
      if (!['left', 'right'].includes(team)) return fail('Unknown team.');
      if (this.phase !== 'lobby') return fail('You can only change that in the lobby.');
      player.team = team;
    }
    this.broadcast();
    return ok();
  }

  startMatch() {
    const ready = this.online;
    if (ready.length < 2) return fail('You need at least 2 players.');
    if (this.mode === 'clash' && !['left', 'right'].every((t) => ready.some((p) => p.team === t))) return fail('Both teams need at least 1 player.');
    this.resetMatch();
    for (const p of this.seated) {
      p.benched = !p.connected;
      this.cancel(`seat:${p.id}`);
    }
    this.startRound();
    return ok();
  }

  // --- rounds --------------------------------------------------------------

  startRound() {
    for (const p of [...this.players.values()]) if (p.left) this.players.delete(p.id);
    const playing = this.seated.filter((p) => !p.benched);
    const sides = this.mode === 'clash' ? new Set(playing.map((p) => p.team)).size : playing.length;
    this.battle = null;
    this.turn = null;
    this.shot = null;
    if (sides < 2) {
      for (const p of this.seated) p.inRound = false;
      this.setPhase('waiting');
      this.broadcast();
      return;
    }
    this.round += 1;
    this.matchWinner = null;
    for (const p of this.seated) {
      p.inRound = playing.includes(p);
      p.ready = false;
      p.earnings = newEarnings();
    }
    const lineup = this.mode === 'clash' ? shuffled(playing, this.rng) : playing;
    this.order = lineup.map((p) => p.id);
    this.battle = createBattle({ mode: this.mode, rng: this.rng, players: lineup.map(({ id, theme, tier, team }) => ({ id, theme, tier, team })) });
    // The first turn moves along each round so nobody always opens.
    this.nextIndex = (this.round - 1) % this.order.length;
    this.teamTurn = this.round % 2 ? 'left' : 'right';
    this.teamIndex = { left: 0, right: 0 };
    this.setPhase('intro', this.timing.ROUND_INTRO_MS, () => this.nextTurn());
    this.broadcast();
  }

  /** 'left' / 'right' or a player id once one side is left, 'none' if nobody is, else null. */
  roundWinner() {
    const alive = this.battle.rafts.filter(raftAlive);
    if (alive.length > 1) return null;
    return alive[0]?.id ?? 'none';
  }

  pickShooter() {
    if (this.mode === 'clash') {
      const team = this.teamTurn;
      this.teamTurn = team === 'left' ? 'right' : 'left';
      const mates = this.battle.rafts.find((r) => r.id === team).modules.map((m) => m.playerId);
      this.tick(this.battle.rafts.find((r) => r.id === team));
      for (let i = 0; i < mates.length; i++) {
        const at = (this.teamIndex[team] + i) % mates.length;
        if (!playerAlive(this.battle, mates[at])) continue;
        this.teamIndex[team] = (at + 1) % mates.length;
        return mates[at];
      }
      return null;
    }
    for (let i = 0; i < this.order.length; i++) {
      const at = (this.nextIndex + i) % this.order.length;
      const id = this.order[at];
      if (!playerAlive(this.battle, id)) continue;
      this.tick(raftOf(this.battle, id));
      if (this.roundWinner()) return null;
      if (!playerAlive(this.battle, id)) continue;
      this.nextIndex = (at + 1) % this.order.length;
      return id;
    }
    return null;
  }

  tick(raft) {
    const events = tickZones(raft);
    this.pendingTicks.push(...events);
    this.award(events);
  }

  nextTurn() {
    if (this.turn) {
      const mod = moduleOf(this.battle, this.turn.shooterId);
      if (mod) mod.smoked = false;
    }
    this.shot = null;
    this.pendingTicks = [];
    const shooterId = this.roundWinner() ? null : this.pickShooter();
    if (this.roundWinner() || !shooterId) return this.finishRound();

    const shooter = this.players.get(shooterId);
    const crew = nextShooter(this.battle, shooterId);
    moduleOf(this.battle, shooterId).lastSlot = crew.slot;
    const targets = this.targetsFor(shooterId);
    const targetId = this.mode === 'clash' ? null : targets.length === 1 ? targets[0] : null;
    let ms = this.timing.TURN_MS;
    const fullEndsAt = this.now() + ms;
    if (!shooter.connected) {
      ms = shooter.offlineTurns ? this.timing.OFFLINE_REPEAT_TURN_MS : this.timing.OFFLINE_TURN_MS;
      shooter.offlineTurns += 1;
    }
    this.turn = { id: ++this.turnSeq, shooterId, crewId: crew.id, targetId, aim: null, ticks: this.pendingTicks, fullEndsAt };
    const phase = this.mode === 'clash' || targetId ? 'aim' : 'target';
    this.setPhase(phase, ms, () => this.timeOut());
    this.broadcast();
  }

  timeOut() {
    this.say(`${this.players.get(this.turn.shooterId).name} ran out of time.`);
    this.nextTurn();
  }

  targetsFor(playerId) {
    return this.battle.rafts.filter((r) => r.id !== playerId && raftAlive(r)).map((r) => r.id);
  }

  // --- turns ---------------------------------------------------------------

  isShooter(player, phase) {
    return this.phase === phase && this.turn?.shooterId === player.id;
  }

  pickTarget(player, payload) {
    if (this.mode !== 'ffa' || !(this.isShooter(player, 'target') || this.isShooter(player, 'aim'))) return fail("It's not your turn.");
    const targetId = isObject(payload) ? payload.targetId : null;
    if (!this.targetsFor(player.id).includes(targetId)) return fail('Pick a raft that is still afloat.');
    this.turn.targetId = targetId;
    this.phase = 'aim';
    this.broadcast();
    return ok();
  }

  hasWeapon(player, weaponId) {
    if (typeof weaponId !== 'string' || !arsenalFor(player.theme).includes(weaponId)) return false;
    return WEAPONS[weaponId].unlimited || (player.ammo[weaponId] ?? 0) > 0;
  }

  aim(player, payload) {
    if (!this.isShooter(player, 'aim')) return;
    const aim = cleanAim(payload);
    if (!aim || payload.turnId !== this.turn.id || !this.hasWeapon(player, payload.weaponId)) return;
    this.turn.aim = { ...aim, weaponId: payload.weaponId };
    this.emit('aim_update', { turnId: this.turn.id, ...this.turn.aim, settled: payload.settled === true }, player.id);
  }

  fire(player, payload) {
    if (!this.isShooter(player, 'aim')) return fail("It's not your turn.");
    const aim = cleanAim(payload);
    if (!aim) return fail('That angle or power is out of range.');
    if (payload.turnId !== this.turn.id) return fail('That turn is over.');
    if (!this.hasWeapon(player, payload.weaponId)) return fail("You're out of ammo for that.");
    const { weaponId } = payload;
    if (!WEAPONS[weaponId].unlimited) player.ammo[weaponId] -= 1;
    player.stats.shots += 1;
    this.turn.aim = { ...aim, weaponId };
    this.shot = {
      id: ++this.shotSeq,
      rev: 0,
      input: { playerId: player.id, crewId: this.turn.crewId, weaponId, ...aim },
      startedAt: this.now() + SHOT_LEAD_MS,
    };
    this.resolveShot();
    return ok();
  }

  resolveShot() {
    const { shot, turn } = this;
    const duel =
      this.mode === 'clash'
        ? { left: 'left', right: 'right', attacker: raftOf(this.battle, turn.shooterId).id }
        : { left: turn.shooterId, right: turn.targetId, attacker: 'left' };
    const { result, after } = simulateShot(this.battle, duel, shot.input);
    Object.assign(shot, { duel, result, after });
    const endsAt = shot.startedAt + result.duration * 1000 + this.timing.SHOT_SETTLE_MS;
    this.setPhase('shot', endsAt - this.now(), () => this.commitShot());
    this.broadcast();
  }

  /** A tap in flight splits a Banana Cluster Bomb early. The shot is re-run with the split time. */
  split(player, payload) {
    if (this.phase !== 'shot' || this.shot.input.playerId !== player.id) return fail('Nothing to split.');
    const { shot } = this;
    if (!WEAPONS[shot.input.weaponId].split || shot.input.splitAt != null) return fail('Nothing to split.');
    if (!isObject(payload) || payload.shotId !== shot.id || !Number.isFinite(payload.at)) return fail('Nothing to split.');
    const elapsed = (this.now() - shot.startedAt) / 1000;
    const at = Math.min(elapsed + 0.05, Math.max(elapsed - SPLIT_LAG_S, payload.at));
    const natural = shot.result.events.find((e) => e.type === 'split')?.t ?? 0;
    if (at < SPLIT_MIN_S || at >= natural) return fail('Too late to split.');
    shot.input.splitAt = Math.round(at * 1000) / 1000;
    shot.rev += 1;
    this.resolveShot();
    return ok();
  }

  commitShot() {
    const { shot } = this;
    const shooter = this.players.get(shot.input.playerId);
    this.battle = shot.after;
    const events = shot.result.events.map((e) => ({ ...e, by: shot.input.playerId }));
    if (shooter && events.some((e) => e.type === 'hit' || e.type === 'overboard')) shooter.stats.hits += 1;
    this.award(events);
    this.nextTurn();
  }

  award(events) {
    for (const e of events) {
      const p = this.players.get(e.by);
      if (!p || p.left) continue;
      const pay = (kind, amount) => {
        p.cash += amount;
        p.earned += amount;
        p.earnings[kind] += amount;
        p.earnings.total += amount;
      };
      if (e.type === 'hit') {
        p.stats.damage += e.damage;
        pay('damage', e.damage * ECONOMY.CASH_PER_DAMAGE);
      } else if (e.type === 'overboard') {
        p.stats.overboards += 1;
        pay('overboards', ECONOMY.OVERBOARD);
      } else if (e.type === 'ko') {
        p.stats.knockouts += 1;
        pay('knockouts', ECONOMY.KNOCKOUT);
      }
    }
  }

  // --- end of round and shop -----------------------------------------------

  finishRound() {
    const winner = this.roundWinner() ?? 'none';
    const won = (p) => p.inRound && !p.left && (this.mode === 'clash' ? p.team === winner : p.id === winner);
    for (const p of this.seated) {
      if (!p.inRound) continue;
      p.earnings.pay = ECONOMY.ROUND_PAY;
      p.earnings.win = won(p) ? ECONOMY.ROUND_WIN : 0;
      const bonus = p.earnings.pay + p.earnings.win;
      p.earnings.total += bonus;
      p.cash += bonus;
      p.earned += bonus;
      if (won(p)) p.wins += 1;
    }
    if (this.mode === 'clash' && winner !== 'none') this.teamWins[winner] += 1;
    this.lastRound = { round: this.round, winner };
    this.lastTicks = this.pendingTicks ?? [];
    this.turn = null;
    this.shot = null;
    const score = this.mode === 'clash' ? (this.teamWins[winner] ?? 0) : (this.players.get(winner)?.wins ?? 0);
    if (score >= this.roundTarget) this.matchWinner = winner;
    this.setPhase('round_end', this.timing.ROUND_END_MS, () => (this.matchWinner ? this.endMatch() : this.openShop()));
    this.broadcast();
  }

  endMatch() {
    this.setPhase('match_end');
    this.broadcast();
  }

  openShop() {
    this.battle = null;
    for (const p of [...this.players.values()]) if (p.left) this.players.delete(p.id);
    for (const p of this.seated) p.ready = false;
    this.setPhase('shop', this.timing.SHOP_MS, () => this.startRound());
    this.broadcast();
  }

  buy(player, payload) {
    if (this.phase !== 'shop') return fail('The shop is closed.');
    const item = isObject(payload) ? payload.item : null;
    if (item === 'tier') {
      if (player.tier >= MAX_TIER) return fail('Your raft is fully upgraded.');
      const cost = ECONOMY.TIER_COST[player.tier + 1];
      if (player.cash < cost) return fail('Not enough cash.');
      player.cash -= cost;
      player.tier += 1;
    } else {
      if (typeof item !== 'string' || !arsenalFor(player.theme).includes(item) || WEAPONS[item].unlimited) return fail("That's not for sale.");
      if ((player.ammo[item] ?? 0) >= ECONOMY.MAX_AMMO) return fail("You can't carry any more of those.");
      if (player.cash < WEAPONS[item].cost) return fail('Not enough cash.');
      player.cash -= WEAPONS[item].cost;
      player.ammo[item] = (player.ammo[item] ?? 0) + 1;
    }
    this.broadcast();
    return ok();
  }

  setReady(player, payload) {
    if (this.phase !== 'shop') return fail('The shop is closed.');
    player.ready = isObject(payload) ? payload.ready !== false : true;
    if (!this.checkShopReady()) this.broadcast();
    return ok();
  }

  checkShopReady() {
    const shoppers = this.online;
    if (!shoppers.length || !shoppers.every((p) => p.ready)) return false;
    this.startRound();
    return true;
  }

  // --- output --------------------------------------------------------------

  say(text) {
    this.notice = { id: ++this.noticeSeq, text };
  }

  emit(event, data, exceptId) {
    for (const p of this.online) if (p.id !== exceptId) this.send(p.socketId, event, data);
  }

  sendSession(player) {
    if (!player.connected) return;
    this.send(player.socketId, 'session', { hostToken: player.id === this.hostId ? this.hostToken : null });
  }

  broadcast() {
    const state = this.snapshot();
    for (const p of this.online) this.send(p.socketId, 'state', state);
  }

  /** What every client may see. Session ids and the host token never go in here. */
  snapshot() {
    const { shot, turn } = this;
    return {
      now: this.now(),
      code: this.code,
      phase: this.phase,
      phaseEndsAt: this.phaseEndsAt,
      phaseMs: this.phaseEndsAt == null ? null : this.phaseEndsAt - this.now(),
      mode: this.mode,
      roundTarget: this.roundTarget,
      allowDuplicates: this.allowDuplicates,
      hostId: this.hostId,
      round: this.round,
      teamWins: this.teamWins,
      lastRound: this.lastRound,
      lastTicks: this.phase === 'round_end' ? this.lastTicks : [],
      matchWinner: this.matchWinner,
      notice: this.notice,
      players: [...this.players.values()].map((p) => ({
        id: p.id,
        name: p.name,
        theme: p.theme,
        team: p.team,
        connected: p.connected,
        benched: p.benched,
        left: p.left,
        inRound: p.inRound,
        cash: p.cash,
        tier: p.tier,
        ammo: p.ammo,
        wins: p.wins,
        ready: p.ready,
        stats: p.stats,
        earnings: p.earnings,
      })),
      battle: this.battle,
      turn: turn && {
        id: turn.id,
        shooterId: turn.shooterId,
        crewId: turn.crewId,
        targetId: turn.targetId,
        aim: turn.aim,
        ticks: turn.ticks,
        turnEndsAt: this.phaseEndsAt,
      },
      shot: shot && {
        id: shot.id,
        rev: shot.rev,
        startedAt: shot.startedAt,
        shooterId: shot.input.playerId,
        crewId: shot.input.crewId,
        weaponId: shot.input.weaponId,
        angle: shot.input.angle,
        power: shot.input.power,
        splitAt: shot.input.splitAt ?? null,
        duel: shot.duel,
        result: shot.result,
      },
    };
  }
}
