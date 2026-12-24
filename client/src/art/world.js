import { INK, at, line, oval, rect, round, shape, tint } from './ink.js';

// --- sky --------------------------------------------------------------------

export function drawSky(ctx, w, h, horizon) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, '#2a9df4');
  g.addColorStop(0.6, '#7ccbfb');
  g.addColorStop(1, '#d4f1ff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawSun(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 4);
  g.addColorStop(0, '#fff6c4cc');
  g.addColorStop(1, '#fff6c400');
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  ctx.fillStyle = '#ffe14a';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#fff4a8';
  ctx.beginPath();
  ctx.arc(x - r * 0.18, y - r * 0.18, r * 0.68, 0, 7);
  ctx.fill();
}

const CLOUDS = [
  'M-70 14C-90 14 -92 -12 -68 -12C-66 -36 -32 -40 -22 -24C-8 -46 34 -40 34 -14C58 -20 74 14 48 14Z',
  'M-54 10C-70 10 -70 -10 -52 -10C-46 -28 -14 -28 -8 -14C4 -24 30 -18 28 -4C44 -8 50 10 36 10Z',
  'M-96 16C-116 16 -114 -8 -94 -8C-92 -26 -62 -30 -54 -14C-42 -40 4 -44 14 -18C28 -34 62 -26 60 -6C84 -10 92 16 72 16Z',
];

/** Soft: no outline, just a cool underside. */
export function drawCloud(ctx, kind) {
  const d = CLOUDS[kind % CLOUDS.length];
  ctx.globalAlpha = 0.92;
  shape(ctx, '#ffffff', d, { lw: 0, shade: [['#dff0fc', rect(-130, 2, 260, 20)]] });
  ctx.globalAlpha = 1;
}

export function drawIsland(ctx, kind) {
  if (kind) {
    shape(ctx, '#8fc8a6', 'M-90 4C-70 -26 -40 -34 -18 -22C6 -48 50 -40 92 4Z', { lw: 0, shade: [['#7db795', 'M-90 4Q0 -12 92 4Z']] });
    return;
  }
  shape(ctx, '#f0dca4', 'M-60 4Q0 -12 60 4Z', { lw: 0 });
  line(ctx, 'M4 -4Q0 -24 10 -44', { lw: 4, stroke: '#a98d66' });
  shape(ctx, '#7dba7a', 'M10 -44C-4 -58 -20 -50 -24 -38C-10 -46 0 -44 10 -44C2 -36 0 -28 2 -22C10 -30 12 -38 10 -44C22 -50 34 -44 36 -32C28 -40 18 -42 10 -44C18 -60 30 -58 38 -52C26 -52 18 -50 10 -44Z', { lw: 0 });
}

// --- waves ------------------------------------------------------------------

/**
 * One band of water across the whole view. Heights are in screen pixels; the
 * phase is tied to world x so waves stay put when the camera moves.
 */
export function drawWave(ctx, { w, h, y, camX, zoom, t, length, height, speed, color, crest, outline = 0 }) {
  const step = Math.max(8, w / 90);
  const top = new Path2D();
  for (let x = -step; x <= w + step; x += step) {
    const world = (x - w / 2) / zoom + camX;
    const yy = y + (Math.sin((world / length) * 6.283 + t * speed) * 0.7 + Math.sin((world / length) * 2.7 - t * speed * 0.6) * 0.3) * height * zoom;
    if (x < 0) top.moveTo(x, yy);
    else top.lineTo(x, yy);
  }
  const fill = new Path2D(top);
  fill.lineTo(w + step, h);
  fill.lineTo(-step, h);
  fill.closePath();
  ctx.fillStyle = color;
  ctx.fill(fill);
  if (outline) {
    ctx.lineWidth = outline * 2.6;
    ctx.strokeStyle = '#17539a';
    ctx.stroke(top);
  }
  if (crest) {
    ctx.lineWidth = Math.max(1.5, 3 * zoom);
    ctx.strokeStyle = crest;
    ctx.stroke(top);
  }
}

// --- floating things --------------------------------------------------------

export function drawChest(ctx, open = false) {
  shape(ctx, '#a8652f', 'M-26 14V-10H26V14Z', { lw: 2.8, shade: [['#7a451a', rect(-28, 2, 56, 14)]] });
  if (open) {
    shape(ctx, '#ffd22e', 'M-23 -9q4 -12 11 -6q6 -9 12 -1q7 -7 12 1q8 -3 10 6Z', { lw: 2.4, shade: [['#fff0a0', oval(-6, -14, 6, 2)]] });
    shape(ctx, '#8a5020', 'M-27 -14L-32 -34Q0 -46 32 -34L27 -14Q0 -24 -27 -14Z', { lw: 2.8 });
  } else shape(ctx, '#b8713a', 'M-27 -9V-18C-26 -32 26 -32 27 -18V-9Z', { lw: 2.8, shade: [['#d9944f', 'M-28 -34H28v9Q0 -30 -28 -22Z']] });
  shape(ctx, '#ffd22e', 'M-20 14V-29l6 -1.5V14ZM14 14V-30.5l6 1.5V14Z', { lw: 2, shade: [] });
  if (!open) shape(ctx, '#ffd22e', round(-6, -14, 12, 13, 2), { lw: 2.2 });
  if (!open) shape(ctx, INK, oval(0, -8, 2), { lw: 0 });
}

export function drawObstacle(ctx, o) {
  if (o.type === 'buoy') return drawBuoy(ctx, o.h);
  if (o.type === 'crates') return drawCrates(ctx, o.count);
  return drawSandbar(ctx, o);
}

function drawBuoy(ctx, h) {
  shape(ctx, '#e2412e', 'M-30 16C-34 -4 -26 -14 -15 -16H15C26 -14 34 -4 30 16Z', { lw: 3, shade: [['#a51f17', 'M-34 4H34V20H-34Z'], ['#ff8272', 'M-20 -14h26v4h-28Z']] });
  shape(ctx, '#e2412e', `M-14 -14L-9 ${-h + 26}H9L14 -14Z`, {
    lw: 3,
    shade: [
      ['#ffffff', `M-16 ${-h * 0.36}H16V${-h * 0.58}H-16Z`],
      ['#00000028', `M-16 -12L-10 ${-h + 24}H-3L-6 -12Z`],
    ],
  });
  shape(ctx, '#3a3f4a', round(-13, -h + 20, 26, 8, 2), { lw: 2.6 });
  shape(ctx, '#ffe14a', `M-8 ${-h + 20}V${-h + 8}Q0 ${-h - 4} 8 ${-h + 8}V${-h + 20}Z`, { lw: 2.6, shade: [['#fff7b8', oval(-2, -h + 11, 3, 5)]] });
}

function drawCrates(ctx, count) {
  for (let i = 0; i < count; i++) {
    at(
      ctx,
      [0, 1.5, -1][i],
      -i * 44 - 22,
      (c) => {
        shape(c, i % 2 ? '#d29a55' : '#c1853f', rect(-22, -22, 44, 44), { lw: 3 });
        shape(c, '#e0b06d', 'M-22 -22H22V-14H-22ZM-22 14H22V22H-22Z', { lw: 2.2 });
        shape(c, '#e0b06d', 'M-22 -14h8v28h-8ZM14 -14h8v28h-8Z', { lw: 2.2 });
        shape(c, '#d29a55', 'M-14 8L8 -14H14V-8L-8 14H-14Z', { lw: 2.2 });
        for (const [x, y] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) shape(c, '#6b4a1c', oval(x, y, 1.6), { lw: 0 });
      },
      { rotate: [0, 0.035, -0.03][i] },
    );
  }
}

function drawSandbar(ctx, { h, palm }) {
  shape(ctx, '#f7dd92', `M-86 16C-74 -4 -62 ${-h} -34 ${-h}H34C60 ${-h} 76 -4 88 16Z`, { lw: 3, shade: [['#dcb75f', 'M-90 2Q0 -10 90 0V20H-90Z'], ['#fff0bd', `M-40 ${-h - 1}H40v4H-46Z`]] });
  for (const [x, y] of [[-34, -8], [-20, -14], [26, -10], [44, -4], [-50, -2]]) shape(ctx, '#c79d49', oval(x, y, 1.8, 1.2), { lw: 0 });
  shape(ctx, '#ff8a6b', 'M34 -14l3 -7l4 6l7 0l-5 5l2 7l-7 -3l-6 4l1 -7l-6 -4Z', { lw: 1.9 });
  const top = -palm + 12;
  shape(ctx, '#b0763c', `M-7 ${-h + 3}Q-9 ${(-h + top) / 2} -4 ${top}H4Q-1 ${(-h + top) / 2} 8 ${-h + 3}Z`, { lw: 2.8, shade: [['#8a5426', `M-12 ${-h + 4}V${top}h8q-4 40 1 ${-h - top + 4}Z`]] });
  let rings = '';
  for (let y = -h - 8; y > top + 8; y -= 11) rings += `M-7 ${y}q6 4 12 0`;
  line(ctx, rings, { lw: 1.7 });
  const leaf = 'M0 0C12 -14 34 -14 46 4C38 0 34 4 30 2C26 6 22 2 18 5C12 2 6 6 0 0Z';
  for (const [turn, flip, s, c] of [[0.5, 1, 0.92, '#3f9a35'], [0.5, -1, 0.92, '#3f9a35'], [-0.7, 1, 0.8, '#4fb83f'], [-0.7, -1, 0.8, '#4fb83f'], [-0.12, 1, 1, '#62cc4c'], [-0.12, -1, 1, '#62cc4c']]) {
    at(ctx, 0, top, (q) => at(q, 0, 0, (k) => { shape(k, c, leaf, { lw: 2.7 }); line(k, 'M3 -1Q20 -10 40 0', { lw: 1.3, stroke: tint('#3f9a35', -0.3) }); }, { rotate: turn }), { sx: flip * s, sy: s });
  }
  for (const [x, y] of [[-5, 3], [5, 4], [0, 7]]) shape(ctx, '#7a4a26', oval(x, top + y, 4.4), { lw: 2 });
}
