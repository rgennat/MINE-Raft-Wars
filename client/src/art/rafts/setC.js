import { at, line, oval, rect, round, shape, tint } from '../ink.js';
import { DECK, crystal, deckPlanks, dots, ledge, window_ } from './parts.js';

// --- Tumbleweed -------------------------------------------------------------

const barrel = (ctx, x, y, w, h) => {
  shape(ctx, '#a8652f', `M${x - w / 2} ${y}q-4 ${-h / 2} 0 ${-h}h${w}q4 ${h / 2} 0 ${h}Z`, { lw: 2.5, shade: [['#7a451a', rect(x - w / 2 - 4, y - h, w * 0.38, h)], ['#c98a4c', rect(x + w * 0.12, y - h, w * 0.18, h)]] });
  line(ctx, `M${x - w / 2 - 1.5} ${y - h * 0.25}h${w + 3}M${x - w / 2 - 1.5} ${y - h * 0.75}h${w + 3}`, { lw: 3, stroke: '#4b515e' });
};

const cactus = (ctx, x, y, h) => {
  const d = `M${x} ${y}V${y - h}M${x} ${y - h * 0.38}h-9v${-h * 0.28}M${x} ${y - h * 0.55}h9v${-h * 0.24}`;
  line(ctx, d, { lw: 12 });
  line(ctx, d, { lw: 7, stroke: '#4d9a3a' });
  line(ctx, `M${x - 1.5} ${y - 4}V${y - h + 2}`, { lw: 1.6, stroke: '#8bdc55' });
  shape(ctx, '#ff6bb0', oval(x, y - h - 5, 4, 3), { lw: 1.7 });
};

const wheel = (ctx, x, y, r, color = '#d8352a') => {
  line(ctx, oval(x, y, r), { lw: 7 });
  line(ctx, oval(x, y, r), { lw: 3.2, stroke: color });
  let d = '';
  for (let i = 0; i < 8; i++) d += `M${x} ${y}L${(x + Math.cos((i * Math.PI) / 4) * r).toFixed(1)} ${(y + Math.sin((i * Math.PI) / 4) * r).toFixed(1)}`;
  line(ctx, d, { lw: 4 });
  line(ctx, d, { lw: 1.6, stroke: '#e8c890' });
  shape(ctx, color, oval(x, y, r * 0.24), { lw: 2 });
};

const logEnds = (ctx, x0, x1, y, r) => {
  for (let x = x0 + r; x <= x1 - r + 1; x += r * 2) {
    shape(ctx, '#b87a42', oval(x, y, r), { lw: 2.6 });
    shape(ctx, '#e8c890', oval(x, y, r * 0.68), { lw: 1.7 });
    line(ctx, oval(x, y, r * 0.34), { lw: 1.4, stroke: '#a06a33' });
  }
};

export const tumbleweed = [
  {
    hull(ctx) {
      // Porch: back posts and a shingled awning over the rear
      line(ctx, 'M-94 -34V-112M-66 -34V-108', { lw: 7 });
      line(ctx, 'M-94 -34V-112M-66 -34V-108', { lw: 3.4, stroke: '#d9a45c' });
      shape(ctx, '#b5652b', 'M-114 -104L-104 -122H-60L-46 -104Z', { lw: 2.9, shade: [['#d8352a', 'M-108 -122h13l-4 20h-16ZM-82 -122h13l6 20h-17Z']] });
      line(ctx, 'M-94 -58H-66M-88 -58V-34M-80 -58V-34M-72 -58V-34', { lw: 4 });
      line(ctx, 'M-94 -58H-66M-88 -58V-34M-80 -58V-34M-72 -58V-34', { lw: 1.7, stroke: '#e8c890' });
      shape(ctx, '#ffd54a', oval(-54, -94, 5, 6), { lw: 2 });
      line(ctx, 'M-54 -104v4', { lw: 2 });
      for (const x of [-74, -26, 22, 70]) at(ctx, x, 5, (c) => barrel(c, 0, 14, 26, 40), { rotate: Math.PI / 2 });
      deckPlanks(ctx, '#c98a4c', -101, 101, DECK, 11);
      shape(ctx, '#8a5426', rect(-101, -23, 202, 8), { lw: 2.6 });
      dots(ctx, '#4a2a14', [[-94, -19], [-50, -19], [-2, -19], [46, -19], [94, -19]], 1.8);
    },
    front(ctx, f) {
      // Swinging saloon door
      line(ctx, `M${f.x1 - 1.5} ${f.y1}V${f.y0 - 1}`, { lw: 6 });
      line(ctx, `M${f.x1 - 1.5} ${f.y1}V${f.y0 - 1}`, { lw: 2.8, stroke: '#d9a45c' });
      shape(ctx, '#d8352a', `M${f.x0 - 1} ${f.y1 - 1}V${f.y0 + 8}q6 1 12 -8V${f.y1 - 1}Z`, { lw: 2.5, shade: [['#a51f17', rect(f.x0 - 2, f.y0, 4, 50)]] });
      line(ctx, `M${f.x0 + 2} ${f.y0 + 14}h6M${f.x0 + 2} ${f.y0 + 19}h6M${f.x0 + 2} ${f.y0 + 24}h6`, { lw: 1.8, stroke: '#ffe9b0' });
    },
  },
  {
    hull(ctx) {
      cactus(ctx, -96, -30, 60);
      logEnds(ctx, -100, 100, 4, 11.1);
      shape(ctx, '#d9a45c', 'M-101 -34H101V-8H-101Z', { lw: 3, shade: [['#b87a42', rect(-104, -18, 210, 12)], ['#f0c98c', rect(-104, -34, 210, 4)]] });
      line(ctx, 'M-101 -21H101M-58 -34V-21M-14 -34V-21M34 -34V-21M72 -34V-21M-76 -21V-8M-34 -21V-8M12 -21V-8M54 -21V-8', { lw: 1.7 });
      for (const x of [-88, 88]) shape(ctx, '#f3e2b8', round(x - 4, -37, 8, 32, 2), { lw: 2.1 });
    },
    tower(ctx, t) {
      // Stagecoach body
      shape(ctx, '#d8352a', `M${t.x0} ${t.y0}H${t.x1}V${t.y1 - 22}Q${t.x1 - 3} ${t.y1 - 12} ${t.x1 - 14} ${t.y1 - 12}H${t.x0 + 14}Q${t.x0 + 3} ${t.y1 - 12} ${t.x0} ${t.y1 - 22}Z`, {
        lw: 3,
        shade: [['#a51f17', rect(t.x0 - 2, t.y0, 12, 70)], ['#f0604f', rect(t.x1 - 7, t.y0, 9, 70)]],
      });
      shape(ctx, '#6b3a16', rect(t.x0 + 2, t.y1 - 14, t.x1 - t.x0 - 4, 14), { lw: 2.4 });
      shape(ctx, '#3a2016', rect(t.x0 + 9, t.y0 + 12, 15, 17), { lw: 2.3, shade: [['#e8c890', `M${t.x0 + 9} ${t.y0 + 12}h15v5q-8 1 -10 12h-5Z`]] });
      shape(ctx, '#e04a3e', rect(t.x0 + 28, t.y0 + 9, 19, 36), { lw: 2.2 });
      shape(ctx, '#3a2016', rect(t.x0 + 31, t.y0 + 12, 13, 15), { lw: 2.1, shade: [['#e8c890', `M${t.x0 + 31} ${t.y0 + 12}h13v14q-3 -10 -13 -9Z`]] });
      dots(ctx, '#ffd54a', [[t.x0 + 44, t.y0 + 34]], 2, 1.3);
      line(ctx, `M${t.x0 + 4} ${t.y1 - 20}h20`, { lw: 2.4, stroke: '#ffd54a' });
      wheel(ctx, t.x0 + 10, t.y1 - 12, 12);
      wheel(ctx, t.x1 - 9, t.y1 - 10, 10);
      ledge(ctx, '#ffd54a', t, { over: 5, h: 6 });
    },
    upper(ctx, u) {
      shape(ctx, '#8a5426', round(u.x0 - 2, u.y0 + 1, 11, u.y1 - u.y0, 2), { lw: 2.3, shade: [['#b87a42', rect(u.x0 + 4, u.y0, 8, 30)]] });
      line(ctx, `M${u.x0 - 2} ${u.y0 + 9}h11`, { lw: 1.7, stroke: '#ffd54a' });
    },
    front(ctx, f) {
      // Hay bales
      const h = (f.y1 - f.y0) / 2;
      for (let i = 0; i < 2; i++) {
        const y = f.y1 - h * (i + 1);
        shape(ctx, '#f2cc55', round(f.x0 - 1, y, 17, h, 3), { lw: 2.5, shade: [['#cf9f2a', rect(f.x0 - 2, y + h * 0.6, 20, h)]] });
        line(ctx, `M${f.x0 + 4} ${y}v${h}M${f.x0 + 11} ${y}v${h}`, { lw: 1.9, stroke: '#a8402a' });
        line(ctx, `M${f.x0 + 1} ${y + 5}l3 2M${f.x0 + 7} ${y + 10}l3 -2M${f.x0 + 12} ${y + 6}l2 2`, { lw: 1.3, stroke: '#a87a18' });
      }
    },
  },
  {
    hull(ctx) {
      // Water tower on stilts
      line(ctx, 'M-110 -34L-103 -150M-72 -34L-79 -150M-108 -70L-76 -112M-74 -70L-106 -112', { lw: 6.4 });
      line(ctx, 'M-110 -34L-103 -150M-72 -34L-79 -150M-108 -70L-76 -112M-74 -70L-106 -112', { lw: 2.9, stroke: '#c98a4c' });
      shape(ctx, '#b87a42', 'M-114 -148L-112 -200H-70L-68 -148Z', { lw: 3, shade: [['#8a5426', 'M-118 -204h17v60h-17Z'], ['#d9a45c', 'M-78 -204h5l2 60h-6Z']] });
      line(ctx, 'M-101 -200l-1 52M-91 -200v52M-81 -200l1 52', { lw: 1.6 });
      line(ctx, 'M-113 -188H-69M-114 -162H-68', { lw: 3.6, stroke: '#4b515e' });
      shape(ctx, '#d8352a', 'M-120 -198L-91 -230L-62 -198Z', { lw: 3, shade: [['#a51f17', 'M-124 -194L-91 -234L-96 -194Z']] });
      shape(ctx, '#7cd0fb', 'M-66 -160q5 7 0 10q-5 -3 0 -10Z', { lw: 1.7 });
      logEnds(ctx, -102, 102, 5, 11.3);
      shape(ctx, '#b87a42', 'M-102 -34H102V-8H-102Z', { lw: 3.1, shade: [['#8a5426', rect(-104, -17, 210, 12)], ['#d9a45c', rect(-104, -34, 210, 4)]] });
      line(ctx, 'M-102 -21H102M-70 -34V-21M-26 -34V-21M22 -34V-21M66 -34V-21M-50 -21V-8M-4 -21V-8M44 -21V-8M84 -21V-8', { lw: 1.7 });
    },
    tower(ctx, t) {
      // Palisade keep
      const n = 5;
      const w = (t.x1 - t.x0) / n;
      for (let i = 0; i < n; i++) {
        const x = t.x0 + i * w;
        shape(ctx, i % 2 ? '#c98a4c' : '#b87a42', `M${x} ${t.y1}V${t.y0}h${w}V${t.y1}Z`, { lw: 2.3, shade: [['#8a5426', rect(x, t.y0, w * 0.35, 90)]] });
      }
      shape(ctx, '#6b3a16', `M${t.x0 - 2} ${t.y0 + 18}h${t.x1 - t.x0 + 4}v6h${t.x0 - t.x1 - 4}ZM${t.x0 - 2} ${t.y1 - 12}h${t.x1 - t.x0 + 4}v6h${t.x0 - t.x1 - 4}Z`, { lw: 2 });
      window_(ctx, -56, t.y0 + 56, 17, 24, '#ffe67a');
      // Star badge
      let star = '';
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 4 : 8.5;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        star += `${i ? 'L' : 'M'}${(-56 + Math.cos(a) * r).toFixed(1)} ${(t.y1 - 17 + Math.sin(a) * r).toFixed(1)}`;
      }
      shape(ctx, '#ffd54a', `${star}Z`, { lw: 1.9 });
      ledge(ctx, '#e8c890', t, { over: 5, h: 7 });
    },
    upper(ctx, u) {
      for (const x of [u.x0 - 0.5, u.x0 + 3.8]) shape(ctx, '#c98a4c', `M${x} ${u.y1}V${u.y0 + 6}l2.2 -6l2.2 6V${u.y1}Z`, { lw: 2.1 });
    },
    front(ctx, f) {
      for (let i = 0; i < 3; i++) shape(ctx, i % 2 ? '#c98a4c' : '#b87a42', `M${f.x0 + i * 5.7} ${f.y1}V${f.y0 + 7}l3 -8l3 8V${f.y1}Z`, { lw: 2.2, shade: [['#8a5426', rect(f.x0 + i * 5.7, f.y0, 2, 50)]] });
      shape(ctx, '#6b3a16', rect(f.x0 - 1.5, f.y0 + 16, 20, 5), { lw: 1.9 });
      shape(ctx, '#e8c890', oval(f.x0 + 8.5, f.y1 - 10, 6), { lw: 1.9 });
      line(ctx, oval(f.x0 + 8.5, f.y1 - 10, 3), { lw: 1.4, stroke: '#a06a33' });
    },
  },
];

// --- Geebs ------------------------------------------------------------------

/** A plastic bottle with cap and label; (x, y) is the middle of its base. */
function plastic(ctx, x, y, h, w, { cap = '#2f8be0', label = '#2fa866', rotate = 0, water = 0.7, lw = 2.4 } = {}) {
  at(ctx, x, y, (c) => {
    const r = w / 2;
    shape(c, '#d3f1ffdd', `M${-r} -2V${-h * 0.62}C${-r} ${-h * 0.76} ${-r * 0.42} ${-h * 0.78} ${-r * 0.42} ${-h * 0.9}H${r * 0.42}C${r * 0.42} ${-h * 0.78} ${r} ${-h * 0.76} ${r} ${-h * 0.62}V-2Q0 2 ${-r} -2Z`, {
      lw,
      shade: [
        ['#5fc0f5', rect(-r, -h * water, w, h)],
        [label, rect(-r, -h * 0.5, w, h * 0.24)],
        ['#ffffff', rect(-r, -h * 0.41, w, h * 0.06)],
        ['#ffffffbb', rect(-r * 0.68, -h * 0.68, w * 0.13, h * 0.6)],
      ],
    });
    shape(c, cap, round(-r * 0.52, -h, r * 1.04, h * 0.12, 1.5), { lw: lw * 0.9 });
  }, { rotate });
}

/** A leafy herb in a pot. Five-lobed leaves, cartoon simple. */
function herb(ctx, x, y, s = 1) {
  at(ctx, x, y, (c) => {
    line(c, 'M0 -12V-44M0 -24L-10 -34M0 -28L10 -38', { lw: 3.4, stroke: '#2b6a1c' });
    for (const [lx, ly, turn, k] of [[-13, -34, -0.9, 0.85], [13, -38, 0.9, 0.85], [0, -46, 0, 1.1]]) {
      at(c, lx, ly, (l) => {
        for (const a of [-1.35, 1.35, -0.7, 0.7, 0]) at(l, 0, 0, (q) => shape(q, '#4fbf3c', 'M0 2C-5 -5 -3.5 -14 0 -20C3.5 -14 5 -5 0 2Z', { lw: 1.8 }), { rotate: a, sx: a === 0 ? 1.05 : Math.abs(a) > 1 ? 0.7 : 0.9 });
      }, { rotate: turn, sx: k });
    }
    shape(c, '#d9703a', 'M-11 -16H11L8 0H-8Z', { lw: 2.3, shade: [['#a84d20', 'M-12 -18h7l2 20h-8Z']] });
    shape(c, '#e88a55', rect(-13, -18, 26, 5), { lw: 2.1 });
  }, { sx: s });
}

const bubbles = (ctx, spots) => {
  for (const [x, y, r] of spots) shape(ctx, '#ffffff99', oval(x, y, r), { lw: 1.4, stroke: '#2f7fb5' });
};

const glass = (ctx, d, water, { lw = 3 } = {}) => shape(ctx, '#dff6ffcc', d, { lw, shade: water });

export const geebs = [
  {
    hull(ctx) {
      herb(ctx, -84, DECK, 0.95);
      // Two layers of lashed bottles, caps forward
      for (let i = 0; i < 3; i++) plastic(ctx, -98 + i * 66, 5, 66, 21, { rotate: Math.PI / 2, cap: ['#e2412e', '#2f8be0', '#ffd54a'][i], label: ['#2fa866', '#ff9d2b', '#2fa866'][i], water: 1 });
      for (let i = 0; i < 3; i++) plastic(ctx, -100 + i * 66, -15, 66, 21, { rotate: Math.PI / 2, cap: ['#2f8be0', '#2fa866', '#e2412e'][i], label: ['#ff5a7a', '#2fa866', '#7c4dff'][i], water: 1 });
      for (const x of [-64, 2, 66]) {
        line(ctx, `M${x} -30q-4 22 0 46`, { lw: 5 });
        line(ctx, `M${x} -30q-4 22 0 46`, { lw: 2.3, stroke: '#e8c890' });
      }
      deckPlanks(ctx, '#d9c46a', -101, 101, DECK, 8);
      line(ctx, 'M-101 -30H101', { lw: 1.2, stroke: '#9a8432' });
    },
    front(ctx, f) {
      plastic(ctx, (f.x0 + f.x1) / 2, f.y1, f.y1 - f.y0 + 2, 15, { cap: '#2fa866', label: '#2f8be0' });
    },
  },
  {
    hull(ctx) {
      herb(ctx, -96, DECK, 0.8);
      line(ctx, 'M-88 -40C-108 -60 -104 -128 -78 -122', { lw: 8 });
      line(ctx, 'M-88 -40C-108 -60 -104 -128 -78 -122', { lw: 4, stroke: '#7fd8ff' });
      // Glass tank hull full of water
      glass(ctx, 'M-101 -32H101V-8Q101 17 80 17H-80Q-101 17 -101 -8Z', [
        ['#5fc0f5', 'M-106 -20Q-60 -26 -20 -20T60 -20T108 -20V22H-106Z'],
        ['#2f93d6', 'M-106 6H106V22H-106Z'],
        ['#ffffffaa', 'M-94 -18h6v24h-6Z'],
      ], { lw: 3.2 });
      bubbles(ctx, [[-60, -6, 5], [-48, 4, 3], [-20, -10, 4], [6, 2, 6], [18, -10, 3], [46, -4, 5], [60, 6, 3], [80, -8, 4], [-78, 6, 3]]);
      shape(ctx, '#2fa866', rect(-103, -35, 206, 8), { lw: 2.8, shade: [['#24864f', rect(-103, -30, 206, 4)], ['#7ddc9a', rect(-103, -35, 206, 2)]] });
      for (const x of [-72, 34]) shape(ctx, '#2fa866', rect(x, -28, 7, 44), { lw: 2.2 });
    },
    tower(ctx, t) {
      // Percolator chamber
      glass(ctx, `M${t.x0} ${t.y0}H${t.x1}L${t.x1 + 2} ${t.y1}H${t.x0 - 2}Z`, [
        ['#5fc0f5', `M${t.x0 - 6} ${t.y1 - 26}q14 -5 30 0t38 0v30h-70Z`],
        ['#eef7ea', `M${t.x0 - 6} ${t.y0}h70v18q-14 8 -28 0t-42 4Z`],
        ['#ffffffcc', rect(t.x0 + 6, t.y0 + 8, 5, 40)],
      ]);
      const x = (t.x0 + t.x1) / 2;
      line(ctx, `M${x} ${t.y0 + 6}V${t.y1 - 12}`, { lw: 6.5 });
      line(ctx, `M${x} ${t.y0 + 6}V${t.y1 - 12}`, { lw: 3, stroke: '#d3f1ff' });
      shape(ctx, '#bfeaff', `M${x - 13} ${t.y1 - 8}q0 -13 13 -13t13 13Z`, { lw: 2.2 });
      line(ctx, `M${x - 7} ${t.y1 - 8}v-5M${x} ${t.y1 - 8}v-6M${x + 7} ${t.y1 - 8}v-5`, { lw: 1.7 });
      bubbles(ctx, [[x - 14, t.y1 - 26, 3.5], [x + 11, t.y1 - 30, 4], [x + 18, t.y1 - 18, 2.5], [x - 9, t.y1 - 38, 2.5]]);
      shape(ctx, '#ff9d2b', rect(t.x0 - 3, t.y1 - 5, t.x1 - t.x0 + 6, 5), { lw: 2 });
      ledge(ctx, '#2fa866', t, { over: 4 });
    },
    upper(ctx, u) {
      shape(ctx, '#7fd8ff', rect(u.x0 + 1, u.y0 + 2, 6, u.y1 - u.y0 - 2), { lw: 2.2, shade: [['#ffffffaa', rect(u.x0 + 2, u.y0, 2, 30)]] });
      shape(ctx, '#ff9d2b', round(u.x0 - 1, u.y0, 10, 5, 2), { lw: 2 });
    },
    front(ctx, f) {
      // Round-bottomed flask
      const x = (f.x0 + f.x1) / 2;
      glass(ctx, `M${x - 4} ${f.y0 + 2}V${f.y0 + 14}C${f.x0 - 5} ${f.y0 + 18} ${f.x0 - 4} ${f.y1} ${x} ${f.y1}S${f.x1 + 5} ${f.y0 + 18} ${x + 4} ${f.y0 + 14}V${f.y0 + 2}Z`, [['#7ddc6a', rect(f.x0 - 6, f.y0 + 21, 32, 24)], ['#ffffffbb', oval(x - 4, f.y0 + 22, 1.8, 4)]], { lw: 2.5 });
      bubbles(ctx, [[x + 3, f.y1 - 8, 2.3], [x - 2, f.y1 - 5, 1.6]]);
      shape(ctx, '#ff9d2b', round(x - 6, f.y0 - 1, 12, 5, 2), { lw: 2 });
    },
  },
  {
    hull(ctx) {
      // Spiral still at the back, venting
      for (const [x, y, r] of [[-100, -236, 10], [-88, -246, 13], [-74, -238, 9]]) shape(ctx, '#f1fbf3ee', oval(x, y, r), { lw: 2 });
      glass(ctx, 'M-108 -34V-196Q-108 -206 -96 -206V-222H-82V-206Q-70 -206 -70 -196V-34Z', [['#5fc0f5', rect(-110, -120, 44, 90)], ['#d9f5e0', rect(-110, -200, 44, 80)], ['#ffffffcc', rect(-103, -196, 5, 150)]]);
      let coil = 'M-88 -196';
      for (let i = 0; i < 6; i++) coil += `q18 5 0 11t0 11`;
      line(ctx, coil, { lw: 6 });
      line(ctx, coil, { lw: 2.8, stroke: '#ff9d2b' });
      bubbles(ctx, [[-96, -60, 4], [-84, -78, 3], [-92, -96, 5], [-80, -106, 3]]);
      shape(ctx, '#2fa866', round(-99, -226, 20, 7, 2), { lw: 2.3 });
      // Tub hull ringed by bottles
      shape(ctx, '#2f8be0', 'M-102 -34H102L94 17H-94Z', { lw: 3.2, shade: [['#1f64a8', 'M-106 2H106V22H-106Z'], ['#7cc4ff', 'M-104 -28H104v4h-208Z']] });
      for (let i = 0; i < 9; i++) plastic(ctx, -84 + i * 21, 14, 38, 15, { cap: ['#e2412e', '#ffd54a', '#2fa866'][i % 3], label: ['#2fa866', '#ff9d2b', '#7c4dff'][i % 3], lw: 2.1 });
      deckPlanks(ctx, '#7ddc9a', -103, 103, DECK, 7);
    },
    tower(ctx, t) {
      // Gravity rig: an upended water-cooler bottle in a bucket
      glass(ctx, `M${t.x0} ${t.y0 + 2}H${t.x1}V${t.y1 - 34}C${t.x1} ${t.y1 - 24} ${t.x1 - 14} ${t.y1 - 24} ${t.x1 - 15} ${t.y1 - 14}H${t.x0 + 15}C${t.x0 + 14} ${t.y1 - 24} ${t.x0} ${t.y1 - 24} ${t.x0} ${t.y1 - 34}Z`, [
        ['#5fc0f5', `M${t.x0 - 4} ${t.y0 + 40}q15 -5 30 0t36 0v60h-70Z`],
        ['#d9f5e0', `M${t.x0 - 4} ${t.y0}h70v32q-10 8 -20 1t-20 2t-28 0Z`],
        ['#ffffffcc', rect(t.x0 + 7, t.y0 + 10, 6, 36)],
        ['#2f7fb544', rect(t.x0, t.y0 + 20, 70, 3)],
        ['#2f7fb544', rect(t.x0, t.y0 + 32, 70, 3)],
      ]);
      bubbles(ctx, [[-66, t.y0 + 50, 3], [-46, t.y0 + 46, 4], [-56, t.y0 + 56, 2.5], [-40, t.y0 + 54, 2.5]]);
      shape(ctx, '#4fbf3c', oval(-56, t.y0 + 21, 9, 8), { lw: 2 });
      line(ctx, `M-56 ${t.y0 + 27}v-12M-60 ${t.y0 + 20}l4 3l4 -3`, { lw: 1.6, stroke: '#e9ffd8' });
      shape(ctx, '#ff9d2b', `M${t.x0 - 1} ${t.y1 - 24}H${t.x1 + 1}L${t.x1 - 4} ${t.y1}H${t.x0 + 4}Z`, { lw: 2.9, shade: [['#d2720f', `M${t.x0 - 4} ${t.y1 - 26}h15l3 28h-16Z`], ['#ffc478', rect(t.x0 - 4, t.y1 - 24, 70, 3)]] });
      ledge(ctx, '#2fa866', t, { over: 5, h: 7 });
    },
    upper(ctx, u) {
      plastic(ctx, u.x0 + 4, u.y1 + 1, u.y1 - u.y0 + 3, 9.5, { cap: '#e2412e', label: '#ffd54a', lw: 2 });
    },
    front(ctx, f) {
      const h = f.y1 - f.y0;
      plastic(ctx, f.x0 + 4, f.y1, h * 0.74, 10, { cap: '#ffd54a', label: '#7c4dff', lw: 2.1 });
      plastic(ctx, f.x1 - 5, f.y1, h + 1, 12, { cap: '#e2412e', label: '#2fa866', lw: 2.2 });
      line(ctx, `M${f.x0 - 1} ${f.y1 - 9}h19`, { lw: 4.2 });
      line(ctx, `M${f.x0 - 1} ${f.y1 - 9}h19`, { lw: 1.9, stroke: '#e8c890' });
    },
  },
];

// --- The Rock ---------------------------------------------------------------

const ammonite = (ctx, x, y, r, color = '#e8c890') => {
  shape(ctx, color, oval(x, y, r), { lw: 2 });
  line(ctx, `M${x} ${y}q${r * 0.4} ${-r * 0.4} ${r * 0.5} ${r * 0.1}q0 ${r * 0.6} ${-r * 0.7} ${r * 0.4}q${-r * 0.6} ${-r * 0.4} ${-r * 0.2} ${-r * 0.9}q${r * 0.6} ${-r * 0.5} ${r * 1.1} 0`, { lw: 1.7, stroke: '#7a4a26' });
};

export const rock = [
  {
    hull(ctx) {
      shape(ctx, '#7b8794', 'M-98 -34L-104 -58L-96 -74L-86 -66L-80 -34Z', { lw: 2.9, shade: [['#59646f', 'M-108 -30v-46h12l2 46Z'], ['#6fb544', 'M-104 -76h20v9l-8 3l-6 -3l-8 4Z']] });
      shape(ctx, '#6b7683', 'M-103 -24L-94 -34H92L103 -26L98 -12L84 -6L70 8L36 10L10 18L-30 13L-58 16L-84 6L-96 -8Z', {
        lw: 3.2,
        shade: [['#4e5863', 'M-108 -6L-50 -2L0 -8L60 -4L108 -12V24H-108Z'], ['#98a4b0', 'M-108 -34H108v7l-60 -1l-50 3l-60 -3l-46 2Z']],
      });
      line(ctx, 'M-98 -16L-40 -12L-10 -18M20 -14L60 -17L98 -14M-70 0L-20 4M10 2L56 -2', { lw: 1.9 });
      line(ctx, 'M-30 -27l8 9l-4 8M50 -28l-6 8', { lw: 1.7 });
      for (const [x, w] of [[-72, 26], [6, 20], [54, 18]]) shape(ctx, '#6fb544', `M${x} -35h${w}l-3 6l-5 -2l-4 5l-5 -5l-4 3Z`, { lw: 1.9 });
      ammonite(ctx, 30, -6, 6.5);
    },
    front(ctx, f) {
      shape(ctx, '#8a96a3', `M${f.x0 - 1} ${f.y1}L${f.x0} ${f.y0 + 9}L${f.x0 + 6} ${f.y0}L${f.x1 - 1} ${f.y0 + 5}L${f.x1 + 2} ${f.y1}Z`, { lw: 2.6, shade: [['#66717e', `M${f.x0 - 4} ${f.y1}V${f.y0}h9l-1 40Z`]] });
      line(ctx, `M${f.x0 + 8} ${f.y0 + 10}l-3 6l4 5`, { lw: 1.6 });
      shape(ctx, '#6fb544', `M${f.x0} ${f.y0 + 6}l6 -7l8 5l-3 4l-4 -2l-3 4Z`, { lw: 1.7 });
    },
  },
  {
    hull(ctx) {
      crystal(ctx, -92, DECK, 17, 58, '#38d6e8', -5);
      crystal(ctx, -78, DECK, 11, 34, '#8f7bff', 3);
      const bands = ['#c9876b', '#e3b58c', '#9aa5b1', '#b5705a', '#7b8794'];
      const body = 'M-102 -34H102L100 -20L94 -8L88 4L74 17H-76L-90 5L-96 -9L-101 -20Z';
      shape(ctx, bands[4], body, {
        lw: 3.3,
        shade: [
          [bands[0], 'M-108 -36H108V-25Q50 -20 0 -25T-108 -25Z'],
          [bands[1], 'M-108 -25Q-54 -30 0 -25T108 -25V-14Q50 -9 0 -14T-108 -14Z'],
          [bands[2], 'M-108 -14Q-54 -19 0 -14T108 -14V-4Q50 1 0 -4T-108 -4Z'],
          [bands[3], 'M-108 -4Q-54 -9 0 -4T108 -4V7Q50 12 0 7T-108 7Z'],
          ['#00000030', 'M-108 4H108V24H-108Z'],
        ],
      });
      line(ctx, 'M-101 -25Q-54 -30 0 -25T100 -25M-97 -14Q-54 -19 0 -14T96 -14M-93 -4Q-54 -9 0 -4T91 -4M-88 7Q-54 2 0 7T84 7', { lw: 1.8 });
      ammonite(ctx, -20, -9, 7.5);
      line(ctx, 'M42 -20l5 -3l5 3l5 -3l5 3M42 -20h22', { lw: 1.9, stroke: '#fff3d6' });
      deckPlanks(ctx, '#aab4bf', -103, 103, DECK, 5);
    },
    tower(ctx, t) {
      const bands = ['#9aa5b1', '#c9876b', '#e3b58c', '#7b8794', '#b5705a'];
      const h = (t.y1 - t.y0) / 5;
      bands.forEach((color, i) => {
        const y = t.y0 + h * i;
        const j = [0, 4, 1, 5, 7][i];
        shape(ctx, color, `M${t.x0 - j} ${y}H${t.x1 + j * 0.6}l${i % 2 ? -2 : 2} ${h / 2}l${i % 2 ? 1 : -1} ${h / 2}H${t.x0 - j - 1}l-1 ${-h / 2}Z`, { lw: 2.5, shade: [[tint(color, -0.22), rect(t.x0 - 12, y, 24, h)], [tint(color, 0.28), rect(t.x1 - 8, y, 20, h)]] });
      });
      ammonite(ctx, t.x0 + 34, t.y0 + 32, 8);
      line(ctx, `M${t.x0 + 14} ${t.y1 - 5}l6 -3l5 4`, { lw: 1.6 });
      ledge(ctx, '#aab4bf', t, { over: 4, h: 6 });
    },
    upper(ctx, u) {
      shape(ctx, '#9aa5b1', `M${u.x0 - 1} ${u.y1}L${u.x0} ${u.y0 + 4}l4 -4l4 5l1 ${u.y1 - u.y0 - 5}Z`, { lw: 2.3, shade: [['#66717e', rect(u.x0 - 2, u.y0, 4, 40)]] });
    },
    front(ctx, f) {
      const x = (f.x0 + f.x1) / 2;
      shape(ctx, '#b5705a', `M${f.x0 - 3} ${f.y1}l1 -12l6 -5h9l6 6l1 11Z`, { lw: 2.5, shade: [['#8a4f3c', rect(f.x0 - 5, f.y1 - 18, 8, 20)]] });
      shape(ctx, '#e3b58c', `M${f.x0} ${f.y1 - 16}l1 -8l6 -4l7 3l2 9Z`, { lw: 2.4 });
      shape(ctx, '#9aa5b1', `M${x - 6} ${f.y1 - 26}l2 ${-(f.y1 - f.y0 - 28)}l4 -2l5 3l2 9Z`, { lw: 2.3 });
    },
  },
  {
    hull(ctx) {
      // Rear crystal spires
      crystal(ctx, -96, DECK, 34, 190, '#38d6e8', -6);
      crystal(ctx, -76, DECK, 24, 138, '#8f7bff', 4);
      crystal(ctx, -110, -28, 18, 84, '#ff7ad0', -8);
      shape(ctx, '#565f78', 'M-106 -22L-96 -34H94L106 -28L102 -10L90 -2L80 14L46 12L22 19L-10 13L-46 18L-74 12L-92 2L-102 -6Z', {
        lw: 3.3,
        shade: [['#3c4459', 'M-110 -4L-50 4L0 -4L50 4L110 -8V24H-110Z'], ['#828ca8', 'M-110 -34H110v6l-60 -1l-50 3l-60 -3l-50 2Z']],
      });
      line(ctx, 'M-60 -26l8 10l-6 9M66 -26l-6 9l5 8', { lw: 1.8 });
      // Glowing geode in the hull
      shape(ctx, '#1d2438', 'M-28 -4C-24 -20 20 -22 28 -6C24 8 -20 10 -28 -4Z', { lw: 2.7, shade: [['#38d6e866', oval(0, -5, 22, 11)]] });
      for (const [x, h, c, l] of [[-16, 11, '#38d6e8', 1], [-6, 14, '#8f7bff', 0], [5, 12, '#ff7ad0', 1], [15, 9, '#38d6e8', -1]]) crystal(ctx, x, 5, 8, h, c, l);
      crystal(ctx, 60, 2, 9, 15, '#38d6e8', 3);
      crystal(ctx, -74, -2, 9, 14, '#8f7bff', -3);
    },
    tower(ctx, t) {
      shape(ctx, '#66708c', `M${t.x0} ${t.y0}H${t.x1}L${t.x1 + 1} ${t.y0 + 26}L${t.x1 + 5} ${t.y0 + 44}L${t.x1 + 3} ${t.y1 - 16}L${t.x1 + 9} ${t.y1}H${t.x0 - 7}L${t.x0 - 4} ${t.y0 + 48}L${t.x0 - 5} ${t.y0 + 22}Z`, {
        lw: 3.1,
        shade: [['#434c66', `M${t.x0 - 12} ${t.y0 - 2}h20l3 30l-4 24l5 40h-28Z`], ['#8c97b5', `M${t.x1 - 8} ${t.y0}h14l4 90h-14l-6 -44Z`]],
      });
      line(ctx, `M${t.x0 + 18} ${t.y0 + 12}l8 6l-3 7M${t.x1 - 14} ${t.y0 + 14}l-6 6`, { lw: 1.7 });
      // Cavern mouth
      shape(ctx, '#141a2c', `M-74 ${t.y1}C-76 ${t.y1 - 26} -68 ${t.y1 - 44} -55 ${t.y1 - 44}S-36 ${t.y1 - 24} -38 ${t.y1}Z`, { lw: 2.8, shade: [['#38d6e855', oval(-56, t.y1 - 4, 18, 24)]] });
      crystal(ctx, -66, t.y1, 9, 20, '#38d6e8', -1);
      crystal(ctx, -47, t.y1, 9, 24, '#ff7ad0', 1);
      crystal(ctx, -56, t.y1, 10, 29, '#8f7bff', 0);
      ledge(ctx, '#aab4d0', t, { over: 4, h: 7 });
    },
    upper(ctx, u) {
      crystal(ctx, u.x0 + 4, u.y1 + 1, 11, u.y1 - u.y0 + 3, '#38d6e8', 0);
    },
    front(ctx, f) {
      crystal(ctx, f.x1 - 3, f.y1, 10, 26, '#ff7ad0', 3);
      crystal(ctx, f.x0 + 2, f.y1, 10, 31, '#38d6e8', -2);
      crystal(ctx, (f.x0 + f.x1) / 2, f.y1, 14, f.y1 - f.y0 + 3, '#8f7bff', 0);
      shape(ctx, '#66708c', `M${f.x0 - 3} ${f.y1}l3 -7l5 2l5 -3l6 3l5 5Z`, { lw: 2.2 });
    },
  },
];
