import { hashSeed, mulberry32 } from '../../../shared/rng.js';
import { OBSTACLE_TYPES, buildObstacle, rollObstacles } from '../../../shared/obstacles.js';
import { WEAPONS, WEAPON_IDS } from '../../../shared/weapons.js';
import { THEMES } from '../../../shared/themes.js';
import { createBattle, moduleOf, nextShooter, playerAlive, raftOf, tickZones } from '../../sim/battle.js';
import { planShot, quickShot, scoreShot, shoot, withError } from './marksman.js';

// Units of work for the suite's worker threads. Every task seeds its own RNG
// from its description, so results don't depend on how work is split up.

const seeded = (...key) => mulberry32(hashSeed(key.join('|')));

/** The six obstacle layouts used for weapon and raft measurements. */
function obstacleSets() {
  const rng = seeded('obstacles');
  const single = OBSTACLE_TYPES.map((type, i) => [buildObstacle(type, [-60, 0, 55][i], rng)]);
  return [...single, rollObstacles(rng), rollObstacles(rng), rollObstacles(rng)];
}
const OBSTACLES = obstacleSets();

const duelBattle = (a, b, obstacles) =>
  createBattle({ mode: 'ffa', obstacles, players: [{ id: 'A', theme: a.theme, tier: a.tier }, { id: 'B', theme: b.theme, tier: b.tier }] });

/** Nudge crew off their starting spots, as earlier hits in a round do. */
function shuffleCrew(battle, raftId, rng) {
  for (const c of raftOf(battle, raftId).crew) c.x += (rng() * 2 - 1) * (c.slot === 2 ? 12 : 32);
}

/** One weapon against one raft design, over every obstacle layout, with crew in mid-round positions. */
function measureShots({ weaponId, theme, tier, shots }) {
  const owner = WEAPONS[weaponId].theme ?? 'wizard';
  const rng = seeded('shots', weaponId, theme, tier);
  const sum = { shots: 0, hits: 0, damage: 0, overboards: 0, impact: 0 };
  const rounds = [...OBSTACLES, ...OBSTACLES];
  rounds.forEach((obstacles, i) => {
    const battle = duelBattle({ theme: owner, tier: 0 }, { theme, tier }, obstacles);
    shuffleCrew(battle, 'B', rng);
    const crewId = `A:${i % 2}`;
    const plan = planShot(battle, 'A', 'B', crewId, weaponId);
    if (!plan) throw new Error(`${weaponId} has no way to reach ${theme} tier ${tier}`);
    for (let n = 0; n < shots; n++) {
      const s = scoreShot(battle, 'B', shoot(battle, 'A', 'B', crewId, weaponId, withError(plan, rng)));
      sum.shots += 1;
      sum.hits += s.damage > 0 || s.overboards > 0 ? 1 : 0;
      sum.damage += s.damage;
      sum.overboards += s.overboards > 0 ? 1 : 0;
      sum.impact += s.impact;
    }
  });
  return sum;
}

/** Lob at the tower crew member, then at each deck crew member, on purpose. */
function measureTower({ theme, tier, shots }) {
  const rng = seeded('tower', theme, tier);
  const out = { tower: { shots: 0, impact: 0, overboards: 0 }, deck: { shots: 0, impact: 0, overboards: 0 } };
  const lobbers = ['tennis_ball', 'grenade', 'dynamite_bundle', 'salt_mortar'];
  for (const weaponId of [...lobbers, ...lobbers, ...lobbers]) {
    const battle = duelBattle({ theme: 'wizard', tier: 0 }, { theme, tier }, OBSTACLES[0]);
    shuffleCrew(battle, 'B', rng);
    for (const slot of [0, 1, 2]) {
      const plan = planShot(battle, 'A', 'B', 'A:0', weaponId, { angles: [50, 57, 64, 71], crewIds: [`B:${slot}`] });
      const into = slot === 2 ? out.tower : out.deck;
      for (let n = 0; n < shots; n++) {
        const s = scoreShot(battle, 'B', shoot(battle, 'A', 'B', 'A:0', weaponId, withError(plan, rng)));
        into.shots += 1;
        into.impact += s.bySlot[slot]?.impact ?? 0;
        into.overboards += s.bySlot[slot]?.overboards ?? 0;
      }
    }
  }
  return out;
}

/** Play a 1v1 round to the end with the real simulation. Returns 'A', 'B' or null. */
export function playRound({ a, b, tier, arsenal, first, rng }) {
  let battle = duelBattle({ theme: a, tier }, { theme: b, tier }, rollObstacles(rng));
  let turn = first;
  let shots = 0;
  const fired = { A: 0, B: 0 };
  const impact = {};
  while (shots < 200) {
    const other = turn === 'A' ? 'B' : 'A';
    tickZones(raftOf(battle, turn));
    if (!playerAlive(battle, turn)) return { winner: other, shots, impact };
    const crew = nextShooter(battle, turn);
    const mod = moduleOf(battle, turn);
    mod.lastSlot = crew.slot;
    const kit = arsenal[turn];
    const weaponId = kit[(fired[turn]++ + (first === 'A' ? 0 : 1)) % kit.length];
    const aim = withError(quickShot(battle, turn, other, crew.id, weaponId, rng), rng, mod.smoked);
    mod.smoked = false;
    const outcome = shoot(battle, turn, other, crew.id, weaponId, aim);
    const use = (impact[weaponId] ??= { shots: 0, impact: 0 });
    use.shots += 1;
    use.impact += scoreShot(battle, other, outcome).impact;
    battle = outcome.after;
    shots += 1;
    if (!playerAlive(battle, other)) return { winner: turn, shots, impact };
    turn = other;
  }
  return { winner: null, shots, impact };
}

function playMatches({ a, b, tier, count, kit }) {
  const arsenal = kit ? { A: THEMES[a].weapons, B: THEMES[b].weapons } : { A: ['tennis_ball'], B: ['tennis_ball'] };
  const out = { a, b, tier, games: 0, winsA: 0, winsB: 0, firstWins: 0, shots: 0, mirrored: 0, impact: {} };
  for (let n = 0; n < count; n++) {
    const first = n % 2 ? 'B' : 'A';
    const key = ['match', a, b, tier, kit, n];
    const game = playRound({ a, b, tier, arsenal, first, rng: seeded(...key) });
    out.games += 1;
    out.shots += game.shots;
    for (const [id, use] of Object.entries(game.impact)) {
      const total = (out.impact[id] ??= { shots: 0, impact: 0 });
      total.shots += use.shots;
      total.impact += use.impact;
    }
    if (game.winner === 'A') out.winsA += 1;
    if (game.winner === 'B') out.winsB += 1;
    if (game.winner === first) out.firstWins += 1;
    if (!kit && n < 12) {
      // Same dice, characters swapped: a character with no hidden stats changes nothing.
      const swapped = playRound({ a: b, b: a, tier, arsenal, first, rng: seeded(...key) });
      if (swapped.winner === game.winner && swapped.shots === game.shots) out.mirrored += 1;
    }
  }
  return out;
}

/** The same shot fired left-to-right and right-to-left must do the same thing. */
function measureSides({ theme, tier }) {
  const rng = seeded('sides', theme, tier);
  let worst = 0;
  let shots = 0;
  const flip = (sets) => sets.map((o) => ({ ...o, x: -o.x, boxes: o.boxes.map((b) => ({ ...b, x0: -b.x1, x1: -b.x0 })) }));
  for (const weaponId of WEAPON_IDS) {
    for (let n = 0; n < 6; n++) {
      const obstacles = OBSTACLES[n];
      const make = (left, right, obs) =>
        createBattle({ mode: 'clash', obstacles: obs, players: [{ id: 'L', team: 'left', ...left }, { id: 'R', team: 'right', ...right }] });
      const target = { theme, tier };
      const shooter = { theme: 'wizard', tier: 0 };
      const aim = { angle: 20 + rng() * 50, power: 45 + rng() * 45 };
      const ltr = shoot(make(shooter, target, obstacles), 'L', 'R', 'L:0', weaponId, aim).after.rafts[1];
      const rtl = shoot(make(target, shooter, flip(obstacles)), 'R', 'L', 'R:0', weaponId, aim).after.rafts[0];
      shots += 2;
      ltr.crew.forEach((c, i) => {
        const d = rtl.crew[i];
        worst = Math.max(worst, Math.abs(c.hp - d.hp), c.out === d.out ? 0 : 100, c.alive ? Math.abs(c.x - d.x) : 0);
      });
    }
  }
  return { worst, shots };
}

const RUN = { shots: measureShots, tower: measureTower, matches: playMatches, sides: measureSides };
export const runTask = (task) => RUN[task.kind](task);
