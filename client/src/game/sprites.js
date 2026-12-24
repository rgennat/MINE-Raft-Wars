import { drawCrew } from '../art/crew.js';
import { drawRaft } from '../art/rafts.js';
import { drawObstacle } from '../art/world.js';

// Rafts and crew are dozens of outlined paths each, so they are drawn once per
// zoom step and then stamped. That is what keeps mid-range phones at 60fps.

const cache = new Map();
const MAX_SPRITES = 220;
const RAFT_BOX = { x: -135, y: -305, w: 270, h: 330 };
const CREW_BOX = { x: -42, y: -100, w: 84, h: 110 };

/** Quarter-octave steps: enough to stay crisp without re-drawing on every camera move. */
const stepFor = (scale) => 2 ** (Math.ceil(Math.log2(Math.max(0.2, Math.min(4, scale))) * 2) / 2);

function sprite(key, scale, box, draw) {
  const step = stepFor(scale);
  const id = `${key}@${step}`;
  let canvas = cache.get(id);
  if (canvas) {
    cache.delete(id);
  } else {
    canvas = document.createElement('canvas');
    canvas.width = Math.ceil(box.w * step);
    canvas.height = Math.ceil(box.h * step);
    const ctx = canvas.getContext('2d');
    ctx.scale(step, step);
    ctx.translate(-box.x, -box.y);
    draw(ctx);
    if (cache.size >= MAX_SPRITES) cache.delete(cache.keys().next().value);
  }
  cache.set(id, canvas);
  return canvas;
}

const stamp = (ctx, canvas, box) => ctx.drawImage(canvas, box.x, box.y, box.w, box.h);

export function stampRaft(ctx, scale, theme, tier, layer, broken) {
  const key = `raft:${theme}:${tier}:${layer}:${broken.join()}`;
  stamp(ctx, sprite(key, scale, RAFT_BOX, (c) => drawRaft(c, theme, tier, layer, broken)), RAFT_BOX);
}

export function stampCrew(ctx, scale, theme, slot, mood, blink) {
  const key = `crew:${theme}:${slot}:${mood}:${blink ? 1 : 0}`;
  stamp(ctx, sprite(key, scale, CREW_BOX, (c) => drawCrew(c, theme, slot, { mood, blink })), CREW_BOX);
}

export function stampObstacle(ctx, scale, o) {
  const box = { x: -95, y: -(o.palm ?? o.h) - 24, w: 190, h: (o.palm ?? o.h) + 48 };
  stamp(ctx, sprite(`obstacle:${o.type}:${o.h}:${o.palm ?? 0}`, scale, box, (c) => drawObstacle(c, o)), box);
}
