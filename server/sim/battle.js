import { CREW, WORLD } from '../../shared/constants.js';
import { rollObstacles } from '../../shared/obstacles.js';
import { raftLayout } from '../../shared/rafts.js';

// A battle is plain JSON. Crew, zones and modules use raft-local coordinates
// (+x = front), so the same raft can be framed on either side of the water.

function buildRaft(id, players, hpScale) {
  const width = players.length * WORLD.MODULE_W;
  const modules = [];
  const crew = [];
  players.forEach((p, i) => {
    const layout = raftLayout(p.theme, p.tier);
    const ox = width / 2 - WORLD.MODULE_W * (i + 0.5);
    modules.push({ playerId: p.id, theme: p.theme, tier: p.tier, ox, broken: [], smoked: false, lastSlot: -1 });
    layout.crew.forEach((spot, slot) => {
      const maxHp = Math.round(CREW.MAX_HP * hpScale);
      crew.push({ id: `${p.id}:${slot}`, playerId: p.id, slot, x: ox + spot.x, y: spot.y, hp: maxHp, maxHp, alive: true, out: null });
    });
  });
  return { id, width, modules, crew, zones: [] };
}

/** The smaller squad gets proportionally tougher crew so uneven teams stay fair. */
export function clashHpScale(mine, theirs) {
  return mine < theirs ? theirs / mine : 1;
}

/**
 * players: [{ id, theme, tier, team }]; order within a team is front to back.
 */
export function createBattle({ mode, players, rng, obstacles }) {
  const rafts =
    mode === 'clash'
      ? ['left', 'right'].map((team) => {
          const mine = players.filter((p) => p.team === team);
          return buildRaft(team, mine, clashHpScale(mine.length, players.length - mine.length));
        })
      : players.map((p) => buildRaft(p.id, [p], 1));
  return { mode, obstacles: obstacles ?? rollObstacles(rng), rafts, zoneSeq: 0 };
}

export const raftOf = (battle, playerId) => battle.rafts.find((r) => r.modules.some((m) => m.playerId === playerId));
export const moduleOf = (battle, playerId) => raftOf(battle, playerId)?.modules.find((m) => m.playerId === playerId);
export const crewOf = (battle, playerId) => raftOf(battle, playerId)?.crew.filter((c) => c.playerId === playerId) ?? [];
export const playerAlive = (battle, playerId) => crewOf(battle, playerId).some((c) => c.alive);
export const raftAlive = (raft) => raft.crew.some((c) => c.alive);

/** The next crew member to fire: living crew take turns, in slot order. */
export function nextShooter(battle, playerId) {
  const mod = moduleOf(battle, playerId);
  const living = crewOf(battle, playerId).filter((c) => c.alive);
  if (!living.length) return null;
  return living.find((c) => c.slot > mod.lastSlot) ?? living[0];
}

/** Which rafts face each other. In Free-for-All the shooter is always on the left. */
export function duelFor(battle, shooterId, targetId) {
  if (battle.mode === 'clash') return { left: 'left', right: 'right', attacker: raftOf(battle, shooterId).id };
  return { left: shooterId, right: targetId, attacker: 'left' };
}

/** Lingering burn and acid tick when the raft that is standing in them starts its turn. */
export function tickZones(raft) {
  const events = [];
  for (const zone of raft.zones) {
    for (const c of raft.crew) {
      if (!c.alive || Math.abs(c.x - zone.x) > zone.r || Math.abs(c.y - zone.y) > 20) continue;
      const damage = Math.min(c.hp, zone.damage);
      c.hp -= damage;
      events.push({ type: 'hit', cause: zone.type, by: zone.by, raftId: raft.id, crewId: c.id, damage, hp: c.hp });
      if (c.hp <= 0) {
        c.alive = false;
        c.out = 'ko';
        events.push({ type: 'ko', cause: zone.type, by: zone.by, raftId: raft.id, crewId: c.id });
      }
    }
    zone.ticks -= 1;
  }
  raft.zones = raft.zones.filter((z) => z.ticks > 0);
  return events;
}

/** Remove a player's crew from the battle (left the room or forfeited). */
export function abandonRaft(battle, playerId) {
  for (const c of crewOf(battle, playerId)) {
    if (c.alive) {
      c.alive = false;
      c.out = 'left';
    }
  }
}
