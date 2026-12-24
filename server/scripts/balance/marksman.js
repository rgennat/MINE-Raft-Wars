import { AIM, CREW, WORLD } from '../../../shared/constants.js';
import { launchState, placement } from '../../../shared/ballistics.js';
import { WEAPONS } from '../../../shared/weapons.js';
import { duelFor } from '../../sim/battle.js';
import { simulateShot } from '../../sim/simulateShot.js';

// A stand-in for a decent human player: works out a good shot with the real
// simulation, then misses the exact angle and power by a realistic amount.

// Set once so a planned Tennis Ball shot lands about 80% of the time, then left
// alone while weapons and rafts were tuned.
export const ERROR = { angle: 3, power: 4.5 };
const SMOKED_ERROR = 1.6;

export function gaussian(rng) {
  return Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
}

/** HP taken off the enemy, where an overboard is worth all the HP it removed. */
export function scoreShot(before, enemyId, outcome) {
  const hp = Object.fromEntries(before.rafts.find((r) => r.id === enemyId).crew.map((c) => [c.id, c.hp]));
  const score = { damage: 0, overboards: 0, impact: 0, bySlot: {} };
  const slot = (id) => (score.bySlot[id.split(':')[1]] ??= { impact: 0, overboards: 0 });
  for (const e of outcome.result.events) {
    if (e.type === 'hit') {
      score.damage += e.damage;
      score.impact += e.damage;
      hp[e.crewId] -= e.damage;
      slot(e.crewId).impact += e.damage;
    } else if (e.type === 'overboard') {
      score.overboards += 1;
      score.impact += hp[e.crewId];
      slot(e.crewId).impact += hp[e.crewId];
      slot(e.crewId).overboards += 1;
    }
  }
  // Burn and acid pay out later; count them for whoever ended the shot inside.
  const after = outcome.after.rafts.find((r) => r.id === enemyId);
  const known = new Set(before.rafts.find((r) => r.id === enemyId).zones.map((z) => z.id));
  for (const z of after.zones) {
    if (known.has(z.id)) continue;
    for (const c of after.crew) {
      if (!c.alive || Math.abs(c.x - z.x) > z.r || Math.abs(c.y - z.y) > 20) continue;
      const damage = Math.min(c.hp, z.damage * z.ticks);
      score.damage += damage;
      score.impact += damage;
      slot(c.id).impact += damage;
    }
  }
  return score;
}

/** Power that puts a shot at this angle through the point (tx, ty), or null. */
export function solvePower({ x, y, dir, weapon, angle, tx, ty }) {
  const m = launchState({ x, y, dir, weapon, angle, power: 50 });
  const a = (angle * Math.PI) / 180;
  const dx = (tx - m.x) * dir;
  const drop = ty - m.y;
  const reach = dx * Math.tan(a) + drop;
  if (dx <= 0 || reach <= 0) return null;
  const speed = Math.sqrt((m.g * dx * dx) / (2 * Math.cos(a) ** 2 * reach));
  const power = ((speed / weapon.speed - weapon.floor) / (1 - weapon.floor)) * 100;
  return power >= AIM.MIN_POWER && power <= AIM.MAX_POWER ? power : null;
}

function targetPoints(weapon, enemy, crewIds) {
  const place = placement('right', enemy.width);
  const front = place.cx + place.dir * (enemy.width / 2);
  if (weapon.skim) return [60, 140, 220, 300].map((d) => ({ tx: front - d, ty: WORLD.WATER_Y }));
  const offsets = weapon.bounces ? [0, -26, -52, -84] : weapon.blast ? [0, -22, 22] : [0];
  return enemy.crew
    .filter((c) => c.alive && (!crewIds || crewIds.includes(c.id)))
    .flatMap((c) =>
      offsets.map((o) => ({ tx: place.cx + place.dir * c.x + o, ty: o ? c.y : c.y - CREW.HEIGHT * 0.55 })),
    );
}

export function shoot(battle, shooterId, targetId, crewId, weaponId, aim) {
  const duel = duelFor(battle, shooterId, targetId);
  const angle = Math.min(AIM.MAX_ANGLE, Math.max(AIM.MIN_ANGLE, aim.angle));
  const power = Math.min(AIM.MAX_POWER, Math.max(AIM.MIN_POWER, aim.power));
  return simulateShot(battle, duel, { playerId: shooterId, crewId, weaponId, angle, power });
}

const shooterSpot = (battle, shooterId, crewId) => {
  const raft = battle.rafts.find((r) => r.id === shooterId);
  const c = raft.crew.find((m) => m.id === crewId);
  const place = placement('left', raft.width);
  return { x: place.cx + c.x, y: c.y, dir: place.dir };
};

/** Careful search: the shot with the best expected result once aim error is included. */
export function planShot(battle, shooterId, targetId, crewId, weaponId, { angles = [10, 17, 25, 35, 45, 55, 65, 74], crewIds } = {}) {
  const weapon = WEAPONS[weaponId];
  const enemy = battle.rafts.find((r) => r.id === targetId);
  const from = shooterSpot(battle, shooterId, crewId);
  const score = (aim) => {
    const s = scoreShot(battle, targetId, shoot(battle, shooterId, targetId, crewId, weaponId, aim));
    if (!crewIds) return s.impact;
    return crewIds.reduce((sum, id) => sum + (s.bySlot[id.split(':')[1]]?.impact ?? 0), 0);
  };
  const options = [];
  for (const { tx, ty } of targetPoints(weapon, enemy, crewIds)) {
    for (const angle of angles) {
      const power = solvePower({ ...from, weapon, angle, tx, ty });
      if (power != null) options.push({ angle, power, value: score({ angle, power }) });
    }
  }
  options.sort((a, b) => b.value - a.value);
  let best = null;
  for (const o of options.slice(0, 8)) {
    const nearby = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].map(([a, p]) => score({ angle: o.angle + a * ERROR.angle, power: o.power + p * ERROR.power }));
    const value = (o.value + nearby.reduce((s, v) => s + v, 0)) / 5;
    if (!best || value > best.value) best = { ...o, value };
  }
  return best;
}

/** Quick decision for full matches: try a few random ideas, then keep the more forgiving of the best two. */
export function quickShot(battle, shooterId, targetId, crewId, weaponId, rng, ideas = 9) {
  const weapon = WEAPONS[weaponId];
  const enemy = battle.rafts.find((r) => r.id === targetId);
  const from = shooterSpot(battle, shooterId, crewId);
  const points = targetPoints(weapon, enemy);
  const value = (aim) => scoreShot(battle, targetId, shoot(battle, shooterId, targetId, crewId, weaponId, aim)).impact;
  const options = [];
  for (let tries = 0; tries < ideas * 3 && options.length < ideas; tries++) {
    const angle = 10 + rng() * 65;
    const point = points[Math.floor(rng() * points.length)];
    const power = solvePower({ ...from, weapon, angle, ...point });
    if (power != null) options.push({ angle, power, value: value({ angle, power }) });
  }
  if (!options.length) return { angle: 50, power: 65 };
  options.sort((a, b) => b.value - a.value);
  const [first, second] = options.slice(0, 2).map((o) => ({ ...o, value: o.value + value(withError(o, rng)) + value(withError(o, rng)) }));
  return second && second.value > first.value ? second : first;
}

export function withError(aim, rng, smoked = false) {
  const k = smoked ? SMOKED_ERROR : 1;
  return { angle: aim.angle + gaussian(rng) * ERROR.angle * k, power: aim.power + gaussian(rng) * ERROR.power * k };
}
