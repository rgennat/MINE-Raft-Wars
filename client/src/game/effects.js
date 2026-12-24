import { INK } from '../art/ink.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Colours for each blast, so weapons look different when they land. */
const BLAST = {
  default: ['#fff6c4', '#ffd22e', '#ff8b1f', '#e2412e'],
  magic_fireball: ['#fff7c4', '#ffd22e', '#ff7a1a', '#d9361a'],
  cosmic_orb: ['#ffffff', '#c9b0ff', '#7c4dff', '#3b1f8f'],
  seismic_boot_stomp: ['#fff3d6', '#e8c890', '#c98a4c', '#8a5426'],
  corrosive_slime_glob: ['#f1ffc4', '#b6f25a', '#7ccf2c', '#3f8a18'],
  salt_mortar: ['#ffffff', '#f3f8ff', '#cfe0f2', '#9fb6cc'],
  banana_cluster_bomb: ['#fffbd0', '#ffe14a', '#ffc31f', '#b9791a'],
  harbor_torpedo: ['#ffffff', '#c9f0ff', '#6cc4f5', '#2f8bd0'],
  buffalo_napalm: ['#fff0b0', '#ffb01f', '#f2601c', '#b3260e'],
  diamond_shatter: ['#ffffff', '#c9faff', '#6fe3ff', '#2fa8d0'],
  bubble_lift: ['#ffffff', '#d9f6ff', '#9fe2ff', '#5ab4ea'],
  dense_smoke_cloud: ['#ffffff', '#e4e9ee', '#c0c8d0', '#8d97a3'],
  stalagmite_spear: ['#ffffff', '#c3ccd6', '#8a96a3', '#59646f'],
  tectonic_boulder: ['#fff0c4', '#e8b56a', '#a07a55', '#5f5044'],
  supersonic_spitball: ['#ffffff', '#d9faff', '#9fe6f5', '#5cc0d8'],
  wooly_bounce_bomb: ['#ffffff', '#fff3d6', '#ffb0cf', '#e0457b'],
};
export const blastColors = (id) => BLAST[id] ?? BLAST.default;

export class Effects {
  constructor() {
    this.max = 320;
    this.clear();
  }

  clear() {
    this.bits = [];
    this.rings = [];
    this.texts = [];
    this.shake = 0;
  }

  add(p) {
    if (this.bits.length >= this.max) this.bits.shift();
    this.bits.push({ age: 0, vx: 0, vy: 0, g: 0, r: 4, spin: 0, turn: rand(0, TAU), shape: 'puff', fade: 0.5, grow: 0, ...p });
  }

  burst(n, make) {
    const count = Math.max(1, Math.round(n * (this.max < 200 ? 0.55 : 1)));
    for (let i = 0; i < count; i++) this.add(make(i, count));
  }

  splash(x, size = 1) {
    this.burst(16 * size, () => ({ x: x + rand(-14, 14) * size, y: -2, vx: rand(-90, 90) * size, vy: rand(-330, -110) * Math.sqrt(size), g: 720, r: rand(2.5, 6) * Math.sqrt(size), life: rand(0.5, 0.95), color: pick(['#ffffff', '#c9f0ff', '#8fd8ff']), shape: 'drop' }));
    this.burst(5 * size, () => ({ x: x + rand(-20, 20) * size, y: rand(-6, 2), vx: rand(-40, 40), vy: rand(-50, -10), r: rand(7, 13) * size, grow: 12, life: rand(0.35, 0.6), color: '#ffffff' }));
    this.rings.push({ x, y: 4, age: 0, life: 0.7, r0: 10 * size, r1: 62 * size, flat: 0.22, color: '#ffffff' });
  }

  blast(x, y, radius, weaponId) {
    const [core, light, mid, deep] = blastColors(weaponId);
    const k = radius / 80;
    this.rings.push({ x, y, age: 0, life: 0.38, r0: radius * 0.3, r1: radius * 1.05, flat: 1, color: light });
    this.burst(15 * Math.max(0.7, k), (i, n) => {
      const a = (i / n) * TAU + rand(-0.3, 0.3);
      const v = rand(40, 190) * k;
      return { x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, r: rand(11, 21) * Math.max(0.65, k), grow: 14, life: rand(0.35, 0.7), color: pick([light, mid, mid, deep]), outline: true, drag: 3.4 };
    });
    this.add({ x, y, r: radius * 0.42, grow: radius * 0.9, life: 0.16, color: core, fade: 0.2 });
    this.burst(9 * Math.max(0.7, k), () => {
      const a = rand(0, TAU);
      return { x, y, vx: Math.cos(a) * rand(120, 330) * k, vy: Math.sin(a) * rand(120, 330) * k - 90, g: 620, r: rand(2.5, 5), life: rand(0.5, 0.95), color: pick([core, light, deep]), shape: 'chip', spin: rand(-12, 12) };
    });
    this.burst(6, () => ({ x: x + rand(-16, 16), y: y + rand(-12, 6), vx: rand(-24, 24), vy: rand(-60, -22), r: rand(9, 16), grow: 10, life: rand(0.8, 1.3), color: '#5c6470', alpha: 0.35 }));
    this.shake = Math.min(12, this.shake + 4 + 5 * k);
  }

  /** A plain knock, for weapons that don't explode. */
  thump(x, y, weaponId) {
    const [core, light, , deep] = blastColors(weaponId);
    this.add({ x, y, r: 17, grow: 24, life: 0.17, color: '#ffffff', shape: 'star', outline: true });
    this.burst(8, () => {
      const a = rand(0, TAU);
      return { x, y, vx: Math.cos(a) * rand(70, 210), vy: Math.sin(a) * rand(70, 210) - 50, g: 560, r: rand(2, 4.5), life: rand(0.35, 0.65), color: pick([core, light, deep]), shape: 'chip', spin: rand(-10, 10) };
    });
    this.shake = Math.min(12, this.shake + 3);
  }

  debris(x, y, colors, n = 14) {
    this.burst(n, () => ({ x: x + rand(-10, 10), y: y + rand(-10, 10), vx: rand(-190, 190), vy: rand(-300, -40), g: 700, r: rand(3, 8), life: rand(0.6, 1.1), color: pick(colors), shape: 'chip', outline: true, spin: rand(-11, 11) }));
  }

  dust(x, y, color = '#fff3d6', n = 6) {
    this.burst(n, () => ({ x: x + rand(-8, 8), y, vx: rand(-70, 70), vy: rand(-46, -6), r: rand(4, 8), grow: 10, life: rand(0.25, 0.5), color, alpha: 0.85 }));
  }

  text(text, x, y, { color = '#ffffff', size = 26, life = 1.25, rise = 52, pop = true, edge = INK } = {}) {
    // Keep numbers that land together from covering each other.
    for (const other of this.texts) if (other.age < 0.45 && Math.abs(other.x - x) < 46 && Math.abs(other.y - y) < 30) y = other.y - 32;
    this.texts.push({ text, x, y, color, size, life, rise, pop, edge, age: 0 });
  }

  update(dt) {
    for (const p of this.bits) {
      p.age += dt;
      p.vy += p.g * dt;
      if (p.drag) {
        const k = Math.exp(-p.drag * dt);
        p.vx *= k;
        p.vy *= k;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.grow * dt;
      p.turn += p.spin * dt;
    }
    this.bits = this.bits.filter((p) => p.age < p.life && !(p.shape === 'drop' && p.y > 8 && p.vy > 0));
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);
    for (const t of this.texts) t.age += dt;
    this.texts = this.texts.filter((t) => t.age < t.life);
    this.shake *= Math.exp(-9 * dt);
  }

  draw(ctx) {
    for (const r of this.rings) {
      const k = r.age / r.life;
      const q = r.r0 + (r.r1 - r.r0) * (1 - (1 - k) ** 2);
      ctx.globalAlpha = (1 - k) * 0.85;
      ctx.lineWidth = 7 * (1 - k) + 1;
      ctx.strokeStyle = r.color;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, q, q * r.flat, 0, 0, TAU);
      ctx.stroke();
    }
    for (const p of this.bits) {
      const k = p.age / p.life;
      ctx.globalAlpha = (p.alpha ?? 1) * (k > p.fade ? 1 - (k - p.fade) / (1 - p.fade) : 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      if (p.shape === 'chip') {
        const c = Math.cos(p.turn) * p.r;
        const s = Math.sin(p.turn) * p.r;
        ctx.moveTo(p.x + c, p.y + s);
        ctx.lineTo(p.x - s * 0.7, p.y + c * 0.7);
        ctx.lineTo(p.x - c, p.y - s);
        ctx.lineTo(p.x + s * 0.7, p.y - c * 0.7);
        ctx.closePath();
      } else if (p.shape === 'star') {
        for (let i = 0; i < 16; i++) {
          const a = p.turn + (i * TAU) / 16;
          const q = i % 2 ? p.r * 0.5 : p.r;
          ctx.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q);
        }
        ctx.closePath();
      } else if (p.shape === 'drop') {
        const len = Math.min(2.2, 1 + Math.abs(p.vy) / 260);
        ctx.ellipse(p.x, p.y, p.r, p.r * len, -Math.atan2(p.vx, -p.vy) * Math.sign(-p.vy || 1), 0, TAU);
      } else ctx.arc(p.x, p.y, Math.max(0.1, p.r), 0, TAU);
      ctx.fill();
      if (p.outline) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Text is drawn in screen space so it stays readable on small screens. */
  drawTexts(ctx, toScreen, zoom, width) {
    const scale = Math.max(0.82, Math.min(1.5, zoom * 1.05));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const t of this.texts) {
      const k = t.age / t.life;
      const pop = t.pop ? Math.min(1, t.age / 0.11) * (1 + 0.45 * Math.max(0, 1 - t.age / 0.26)) : 1;
      const size = t.size * scale * pop;
      const [sx, sy] = toScreen(t.x, t.y);
      const y = sy - t.rise * Math.max(0.7, zoom) * (1 - (1 - k) ** 2);
      ctx.font = `${size}px "Lilita One", sans-serif`;
      const half = ctx.measureText(t.text).width / 2 + 8;
      const x = Math.min(width - half, Math.max(half, sx));
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.lineWidth = Math.max(4, size * 0.24);
      ctx.strokeStyle = t.edge;
      ctx.strokeText(t.text, x, Math.max(size, y));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, x, Math.max(size, y));
    }
    ctx.globalAlpha = 1;
  }
}
