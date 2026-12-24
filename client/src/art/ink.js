// Drawing helpers shared by all the canvas art. Shapes are SVG path strings,
// filled flat and finished with a thick dark outline.

export const INK = '#231815';

const paths = new Map();
export function P(d) {
  let path = paths.get(d);
  if (!path) paths.set(d, (path = new Path2D(d)));
  return path;
}

/**
 * Fill, optionally shade, then outline a path.
 * shade: [color, pathString] pairs painted inside the shape only.
 */
export function shape(ctx, fill, d, { lw = 2.4, stroke = INK, shade } = {}) {
  const path = P(d);
  ctx.fillStyle = fill;
  if (fill) ctx.fill(path);
  if (shade) {
    ctx.save();
    ctx.clip(path);
    for (const [color, inner] of shade) {
      ctx.fillStyle = color;
      ctx.fill(P(inner));
    }
    ctx.restore();
  }
  if (lw && stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(path);
  }
}

export function line(ctx, d, { lw = 2, stroke = INK } = {}) {
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(P(d));
}

export const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
export const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
export function round(x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  return `M${x + q} ${y}h${w - 2 * q}a${q} ${q} 0 0 1 ${q} ${q}v${h - 2 * q}a${q} ${q} 0 0 1 ${-q} ${q}h${-(w - 2 * q)}a${q} ${q} 0 0 1 ${-q} ${-q}v${-(h - 2 * q)}a${q} ${q} 0 0 1 ${q} ${-q}Z`;
}

export function star(x, y, r, inner = 0.45, points = 5, turn = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = turn + (i * Math.PI) / points;
    const q = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(2)} ${(y + Math.sin(a) * q).toFixed(2)}`;
  }
  return `${d}Z`;
}

export function at(ctx, x, y, draw, { rotate = 0, sx = 1, sy = sx } = {}) {
  ctx.save();
  ctx.translate(x, y);
  if (rotate) ctx.rotate(rotate);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
  draw(ctx);
  ctx.restore();
}

export function vertical(ctx, y0, y1, ...colors) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  return g;
}

export function tint(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const to = amount < 0 ? 0 : 255;
  const k = Math.abs(amount);
  const mix = (v) => Math.round(v + (to - v) * k);
  return `rgb(${mix((n >> 16) & 255)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}
