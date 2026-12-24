import { INK, line, oval, rect, shape, tint } from '../ink.js';

/** Water line is y = 0, deck is y = -34, and hulls run a little under water. */
export const DECK = -34;

/** A run of planks along the deck, with end grain and nails. */
export function deckPlanks(ctx, color, x0 = -98, x1 = 98, y = DECK, h = 8) {
  shape(ctx, color, rect(x0, y, x1 - x0, h), { lw: 2.6, shade: [[tint(color, -0.25), rect(x0, y + h * 0.55, x1 - x0, h)], [tint(color, 0.25), rect(x0, y, x1 - x0, 2.2)]] });
  let d = '';
  for (let x = x0 + 24; x < x1 - 8; x += 26) d += `M${x} ${y + 1.5}v${h - 3}`;
  line(ctx, d, { lw: 1.4 });
}

export function dots(ctx, color, spots, r = 1.6, lw = 0) {
  for (const [x, y] of spots) shape(ctx, color, oval(x, y, r), { lw });
}

/** Rows of offset blocks inside a box, drawn as mortar lines. */
export function bricks(ctx, x0, y0, x1, y1, { row = 11, brick = 17, color = '#00000055', lw = 1.5 } = {}) {
  let d = '';
  let i = 0;
  for (let y = y1; y > y0 + 1; y -= row, i++) {
    if (y < y1) d += `M${x0} ${y}H${x1}`;
    for (let x = x0 + (i % 2 ? brick * 0.5 : brick); x < x1 - 2; x += brick) d += `M${x} ${y}V${Math.max(y0, y - row)}`;
  }
  line(ctx, d, { lw, stroke: color });
}

/** A solid tower box with a lit front edge and a shaded back. */
export function block(ctx, color, { x0, x1, y0, y1 }, { flare = 0, lw = 2.8, light = 0.22, dark = -0.2, shade = [] } = {}) {
  shape(ctx, color, `M${x0} ${y0}H${x1}L${x1 + flare} ${y1}H${x0 - flare}Z`, {
    lw,
    shade: [
      [tint(color, dark), rect(x0 - flare - 2, y0 - 2, (x1 - x0) * 0.26 + flare, y1 - y0 + 4)],
      [tint(color, light), rect(x1 - (x1 - x0) * 0.14, y0 - 2, (x1 - x0) * 0.2 + flare, y1 - y0 + 4)],
      ...shade,
    ],
  });
}

/** The walkway on top of a tower. */
export function ledge(ctx, color, { x0, x1, y0 }, { h = 7, over = 3 } = {}) {
  shape(ctx, color, rect(x0 - over, y0, x1 - x0 + over * 2, h), { lw: 2.6, shade: [[tint(color, -0.24), rect(x0 - over, y0 + h * 0.55, x1 - x0 + over * 2, h)], [tint(color, 0.3), rect(x0 - over, y0, x1 - x0 + over * 2, 2)]] });
}

export function crystal(ctx, x, y, w, h, color, lean = 0) {
  const tip = x + lean;
  shape(ctx, color, `M${x - w / 2} ${y}L${tip - w * 0.42} ${y - h * 0.72}L${tip} ${y - h}L${tip + w * 0.42} ${y - h * 0.68}L${x + w / 2} ${y}Z`, {
    lw: 2.3,
    shade: [
      [tint(color, 0.55), `M${x - w * 0.12} ${y}L${tip - w * 0.06} ${y - h * 0.7}L${tip} ${y - h}L${tip + w * 0.5} ${y - h * 0.68}L${x + w * 0.2} ${y}Z`],
      [tint(color, -0.25), `M${x - w} ${y}V${y - h}H${tip - w * 0.2}L${x - w * 0.24} ${y}Z`],
    ],
  });
}

export function gem(ctx, x, y, r, color = '#6fe3ff') {
  shape(ctx, color, `M${x - r * 0.6} ${y - r * 0.7}h${r * 1.2}l${r * 0.5} ${r * 0.6}l${-r * 1.1} ${r * 1.1}l${-r * 1.1} ${-r * 1.1}Z`, {
    lw: 2,
    shade: [[tint(color, 0.65), `M${x - r * 0.6} ${y - r * 0.8}h${r * 0.6}l${-r * 0.2} ${r * 0.7}h${-r}Z`], [tint(color, -0.2), `M${x + r * 0.25} ${y - r * 0.1}h${r}l${-r * 1.25} ${r * 1.2}Z`]],
  });
  line(ctx, `M${x - r * 1.05} ${y - r * 0.1}h${r * 2.1}`, { lw: 1.2 });
}

/** A pennant that streams toward the back of the raft. */
export function flag(ctx, x, y, h, color, { w = 26, emblem } = {}) {
  line(ctx, `M${x} ${y}V${y - h}`, { lw: 4.6 });
  line(ctx, `M${x} ${y}V${y - h}`, { lw: 1.8, stroke: '#d9b36c' });
  shape(ctx, color, `M${x} ${y - h + 1}q${-w * 0.35} -5 ${-w * 0.6} 0t${-w * 0.4} 0l${w * 0.22} 7l${-w * 0.22} 8q${w * 0.2} 3 ${w * 0.4} 0t${w * 0.6} 0Z`, { lw: 2.2 });
  emblem?.(x - w * 0.42, y - h + 8.5);
  shape(ctx, '#ffd54a', oval(x, y - h - 1, 2.8), { lw: 1.8 });
}

export const window_ = (ctx, x, y, w, h, color = '#ffe67a', frame = INK) => {
  shape(ctx, color, `M${x - w / 2} ${y}v${-h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}Z`, { lw: 2.4, stroke: frame, shade: [['#ffffff77', rect(x - w / 2, y - h, w * 0.4, h)]] });
  line(ctx, `M${x} ${y}v${-h + 1}M${x - w / 2} ${y - h * 0.42}h${w}`, { lw: 1.5, stroke: frame });
};
