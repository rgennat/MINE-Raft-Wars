import { raftLayout } from '../../../shared/rafts.js';
import { INK, shape } from './ink.js';
import { drawDuck } from './rafts/duck.js';
import { boot, slug, wizard } from './rafts/setA.js';
import { lama, nuggets, tugboat } from './rafts/setB.js';
import { geebs, rock, tumbleweed } from './rafts/setC.js';

const RAFT_ART = { wizard, boot, slug, tugboat, nuggets, lama, tumbleweed, geebs, rock };

/**
 * Rafts are drawn around their module centre with +x as the front. `layer`
 * 'back' sits behind the crew, 'front' holds the cover in front of them.
 * Collision boxes come from shared/rafts.js, so what you see is what blocks.
 */
export function drawRaft(ctx, theme, tier, layer, broken = []) {
  if (tier === 0) return drawDuck(ctx, layer);
  const boxes = Object.fromEntries(raftLayout(theme, tier).parts.map((p) => [p.id, p]));
  const art = RAFT_ART[theme][tier - 1];
  if (layer === 'back') {
    art.hull(ctx, boxes);
    if (boxes.tower) {
      if (broken.includes('upper')) rubble(ctx, boxes.upper);
      else art.upper(ctx, boxes.upper);
      art.tower(ctx, boxes.tower);
    }
  } else art.front(ctx, boxes.front);
}

function rubble(ctx, u) {
  shape(ctx, '#8d8378', `M${u.x0 - 5} ${u.y1}l4 -6l4 2l4 -4l5 5l3 3Z`, { lw: 2, stroke: INK });
}
