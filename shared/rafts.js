import { WORLD } from './constants.js';
import { THEMES } from './themes.js';

// Raft-local coordinates: x = 0 is the module centre, +x is the front (toward
// the enemy). Parts are boxes that stop projectiles; crew are never blocked by
// them, so cover can't also act as a guard rail against knockoffs.

const DECK = WORLD.DECK_Y;

const TIERS = [
  { crew: [44, -46], front: null, tower: null },
  { crew: [42, -46], front: { x0: 72, x1: 86, h: 30 }, tower: null },
  { crew: [44, -4], front: { x0: 72, x1: 87, h: 34 }, tower: { x0: -88, x1: -34, h: 60, parapet: 15 } },
  { crew: [44, -4], front: { x0: 71, x1: 88, h: 38 }, tower: { x0: -89, x1: -33, h: 84, parapet: 19 } },
];

// Small silhouette differences. The balance suite checks that they stay fair.
const SHAPE = {
  wizard: { front: 1, tower: 4, shift: 0 },
  boot: { front: 2, tower: -2, shift: 1 },
  slug: { front: -2, tower: 0, shift: -1 },
  tugboat: { front: 0, tower: 2, shift: 0 },
  nuggets: { front: 1, tower: -1, shift: 1 },
  lama: { front: -1, tower: 1, shift: -1 },
  tumbleweed: { front: 0, tower: -3, shift: 1 },
  geebs: { front: -2, tower: 4, shift: 0 },
  rock: { front: 2, tower: 0, shift: 0 },
};

function buildLayout(themeId, tier) {
  const t = TIERS[tier];
  const s = SHAPE[themeId];
  const parts = [];
  const platforms = [];
  const crew = t.crew.map((x) => ({ x, y: DECK }));
  if (t.front) {
    parts.push({ id: 'front', kind: 'front', x0: t.front.x0, x1: t.front.x1, y0: DECK - t.front.h - s.front, y1: DECK });
  }
  if (t.tower) {
    const x0 = t.tower.x0 + s.shift;
    const x1 = t.tower.x1 + s.shift;
    const top = DECK - t.tower.h - s.tower;
    parts.push({ id: 'tower', kind: 'tower', x0, x1, y0: top, y1: DECK });
    parts.push({ id: 'upper', kind: 'upper', x0: x1 - 8, x1, y0: top - t.tower.parapet, y1: top });
    platforms.push({ x0, x1, y: top });
    crew.push({ x: (x0 + x1) / 2 - 3, y: top });
  }
  return Object.freeze({ width: WORLD.MODULE_W, deckY: DECK, crew, parts, platforms });
}

const LAYOUTS = Object.fromEntries(
  Object.keys(THEMES).map((id) => [id, TIERS.map((_, tier) => buildLayout(id, tier))]),
);

export const MAX_TIER = TIERS.length - 1;
export const raftLayout = (themeId, tier) => LAYOUTS[themeId][tier];
export const crewCount = (tier) => (tier >= 2 ? 3 : 2);
