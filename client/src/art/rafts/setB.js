import { INK, at, line, oval, rect, round, shape, tint } from '../ink.js';
import { DECK, block, bricks, deckPlanks, dots, flag, gem, ledge } from './parts.js';

const GOLD = '#ffcf2e';
const GOLD_DARK = '#d18f0c';
const GOLD_LIGHT = '#fff0a0';

// --- Tugboat ----------------------------------------------------------------

const tyre = (ctx, x, y, r = 9) => {
  shape(ctx, '#3a3f4a', oval(x, y, r), { lw: 2.4 });
  shape(ctx, '#8b929e', oval(x, y, r * 0.42), { lw: 2 });
  line(ctx, `M${x} ${y - r}v-7`, { lw: 2.2 });
};

const lifeRing = (ctx, x, y, r) => {
  shape(ctx, '#ffffff', oval(x, y, r), { lw: 2.3, shade: [['#e2412e', `M${x - r} ${y - r}h${r}v${r}h${-r}ZM${x} ${y}h${r}v${r}h${-r}Z`]] });
  shape(ctx, '#5ab4ea', oval(x, y, r * 0.45), { lw: 2 });
};

const smokePuffs = (ctx, x, y, color = '#e9edf2') => {
  for (const [dx, dy, r] of [[-14, -22, 9], [-6, -12, 7], [0, -3, 5]]) shape(ctx, color, oval(x + dx, y + dy, r), { lw: 2 });
};

const bananaMark = (ctx, x, y, s = 1) =>
  at(ctx, x, y, (c) => {
    shape(c, '#ffe14a', 'M-11 -4C-6 6 6 7 12 -5l-3 -2C5 0 -4 0 -8 -6Z', { lw: 2 });
    shape(c, '#6b4a1c', 'M9 -7l4 -3l2 2l-3 3Z', { lw: 1.4 });
  }, { sx: s });

export const tugboat = [
  {
    hull(ctx) {
      // Outboard motor
      shape(ctx, '#3a3f4a', 'M-112 -8h10v24h-6l-6 4v-8Z', { lw: 2.4 });
      shape(ctx, '#e2412e', 'M-118 -40Q-118 -48 -108 -48H-98V-24H-114Q-119 -28 -118 -40Z', { lw: 2.8, shade: [['#a51f17', 'M-120 -30h26v8h-26Z'], ['#ffffff', 'M-116 -40h20v3.4h-20Z']] });
      shape(ctx, '#ffffff', 'M-100 -34H98C110 -34 112 -30 106 -22C98 -2 84 14 62 16H-82C-94 14 -100 0 -100 -34Z', {
        lw: 3.2,
        shade: [['#1f6fc4', 'M-104 -14H114V20H-104Z'], ['#164f8d', 'M-104 4Q0 14 110 0V22H-104Z'], ['#d6dde6', 'M-104 -20H114v5h-104Z']],
      });
      deckPlanks(ctx, '#d9a45c', -98, 100, DECK, 7);
      for (const x of [-70, -26, 18, 60]) tyre(ctx, x, -8, 9);
      line(ctx, 'M-92 -34v-26M-92 -58h22M-70 -34v-24', { lw: 4.6 });
      line(ctx, 'M-92 -34v-26M-92 -58h22M-70 -34v-24', { lw: 1.8, stroke: '#ffffff' });
    },
    front(ctx, f) {
      shape(ctx, '#c98a4c', rect(f.x0, f.y0, 14, f.y1 - f.y0), { lw: 2.5, shade: [['#a06a33', rect(f.x0, f.y0, 4, 50)]] });
      line(ctx, `M${f.x0} ${f.y0 + 15}h14`, { lw: 1.8 });
      lifeRing(ctx, f.x0 + 7, f.y0 + 15, 10);
    },
  },
  {
    hull(ctx) {
      // Smokestack
      smokePuffs(ctx, -96, -140);
      shape(ctx, '#2b2f3a', 'M-104 -34L-102 -134H-86L-84 -34Z', { lw: 3, shade: [['#e2412e', 'M-108 -116h30v18h-30Z'], ['#ffffff', 'M-108 -119h30v4h-30ZM-108 -99h30v4h-30Z'], ['#00000040', 'M-108 -136h11v104h-11Z']] });
      shape(ctx, '#3a3f4a', round(-106, -139, 24, 8, 2), { lw: 2.6 });
      shape(ctx, '#c8372a', 'M-101 -44Q-98 -34 -84 -34H84C94 -36 104 -42 112 -48C112 -20 102 12 78 17H-80C-98 14 -104 -10 -101 -44Z', {
        lw: 3.2,
        shade: [['#2b2f3a', 'M-106 -4H116V22H-106Z'], ['#ffffff', 'M-106 -9H116v5h-222Z'], ['#e8604f', 'M-90 -33H90v4h-180Z']],
      });
      deckPlanks(ctx, '#d9a45c', -92, 92, DECK, 6);
      for (const x of [-64, -22, 20, 62]) tyre(ctx, x, -9, 10);
      dots(ctx, '#ffd54a', [[92, -30]], 4, 2);
    },
    tower(ctx, t) {
      block(ctx, '#ffffff', t, { dark: -0.16, light: 0 });
      shape(ctx, '#1f6fc4', rect(t.x0, t.y1 - 14, t.x1 - t.x0, 14), { lw: 2.2 });
      for (const x of [t.x0 + 16, t.x0 + 39]) {
        shape(ctx, '#ffd54a', oval(x, t.y0 + 26, 9.5), { lw: 2.2 });
        shape(ctx, '#8fdcff', oval(x, t.y0 + 26, 6.5), { lw: 1.9, shade: [['#ffffffcc', oval(x - 2, t.y0 + 24, 2.4)]] });
      }
      ledge(ctx, '#e2412e', t, { over: 5 });
    },
    upper(ctx, u) {
      shape(ctx, '#ffffff', rect(u.x0, u.y0, 8, u.y1 - u.y0), { lw: 2.3, shade: [['#e2412e', rect(u.x0, u.y0 + 5, 8, 5)]] });
    },
    front(ctx, f) {
      const x = (f.x0 + f.x1) / 2;
      shape(ctx, '#3a3f4a', rect(f.x0 + 4, f.y0, 7, f.y1 - f.y0), { lw: 2.2 });
      for (let i = 0; i < 3; i++) shape(ctx, i % 2 ? '#4b515e' : '#3a3f4a', round(f.x0 - 1, f.y1 - 11 - i * 11, 17, 10.5, 5), { lw: 2.3, shade: [['#6b7280', rect(f.x0 + 1, f.y1 - 9 - i * 11, 13, 2)]] });
      shape(ctx, '#ffd54a', oval(x, f.y0 + 1.5, 4), { lw: 2 });
    },
  },
  {
    hull(ctx) {
      // Mast with crow's nest
      line(ctx, 'M-92 -34V-214', { lw: 8 });
      line(ctx, 'M-92 -34V-214', { lw: 3.8, stroke: '#8d97a3' });
      line(ctx, 'M-92 -188L-60 -120M-92 -188L-112 -40', { lw: 1.6 });
      shape(ctx, '#a8652f', 'M-108 -192H-76L-80 -170H-104Z', { lw: 2.7, shade: [['#7a451a', 'M-110 -194h11l2 26h-13Z']] });
      line(ctx, 'M-109 -192H-75M-105 -181H-79', { lw: 3 });
      flag(ctx, -92, -210, 26, '#20242e', { w: 36, emblem: (x, y) => bananaMark(ctx, x, y - 1, 0.62) });
      // Riveted steel hull
      shape(ctx, '#7d8896', 'M-104 -40L-96 -34H90L112 -46C112 -26 106 0 90 17H-86C-100 8 -106 -16 -104 -40Z', {
        lw: 3.3,
        shade: [['#59636f', 'M-110 -2H118V22H-110Z'], ['#c8372a', 'M-110 8H118V22H-110Z'], ['#a7b1bc', 'M-98 -33H94v4h-192Z']],
      });
      line(ctx, 'M-50 -28V8M0 -28V8M50 -28V8', { lw: 1.9 });
      const rivets = [];
      for (const x of [-94, -56, -44, -6, 6, 44, 56, 92]) for (const y of [-22, -10, 2]) rivets.push([x, y]);
      dots(ctx, '#3d4651', rivets, 1.6);
      bananaMark(ctx, 26, -10, 1.25);
      for (const x of [-74, -26]) {
        shape(ctx, '#2b2f3a', oval(x, -12, 8), { lw: 2.4 });
        shape(ctx, '#59636f', round(x - 1, -16, 18, 7, 2), { lw: 2.2 });
      }
      deckPlanks(ctx, '#a7b1bc', -98, 94, DECK, 5);
    },
    tower(ctx, t) {
      block(ctx, '#8d97a3', t, { flare: 3 });
      shape(ctx, '#20242e', round(t.x0 + 8, t.y0 + 20, t.x1 - t.x0 - 12, 10, 3), { lw: 2.3, shade: [['#ffd54a', rect(t.x0 + 8, t.y0 + 24, 60, 4)]] });
      // A monkey-face emblem on the bridge
      const x = (t.x0 + t.x1) / 2;
      const y = t.y0 + 52;
      for (const s of [-1, 1]) shape(ctx, '#8b5630', oval(x + s * 13, y - 1, 5), { lw: 2 });
      shape(ctx, '#8b5630', oval(x, y, 12.5, 12), { lw: 2.3 });
      shape(ctx, '#f0c08d', `M${x - 9} ${y - 1}q0 -7 5 -7q4 0 4 3q0 -3 4 -3q5 0 5 7q1 11 -9 11t-9 -11Z`, { lw: 1.6 });
      dots(ctx, INK, [[x - 4, y - 2], [x + 4, y - 2]], 1.9);
      line(ctx, `M${x - 4} ${y + 4}q4 3 8 0`, { lw: 1.8 });
      dots(ctx, '#3d4651', [[t.x0 + 6, t.y0 + 14], [t.x1 - 6, t.y0 + 14], [t.x0 + 4, t.y1 - 6], [t.x1 - 4, t.y1 - 6]], 1.8);
      ledge(ctx, '#c8372a', t, { over: 5 });
    },
    upper(ctx, u) {
      shape(ctx, '#8d97a3', rect(u.x0, u.y0, 8, u.y1 - u.y0), { lw: 2.4, shade: [['#59636f', rect(u.x0, u.y0, 3, 40)]] });
      dots(ctx, '#3d4651', [[u.x0 + 5, u.y0 + 5], [u.x0 + 5, u.y1 - 5]], 1.5);
    },
    front(ctx, f) {
      block(ctx, '#7d8896', f, { lw: 2.7 });
      shape(ctx, '#59636f', round(f.x0 + 4, f.y0 + 10, 25, 8, 2), { lw: 2.4 });
      shape(ctx, '#3d4651', round(f.x0 + 25, f.y0 + 8, 6, 12, 2), { lw: 2.2 });
      dots(ctx, '#3d4651', [[f.x0 + 4, f.y0 + 5], [f.x1 - 4, f.y0 + 5], [f.x0 + 4, f.y1 - 6], [f.x1 - 4, f.y1 - 6]], 1.6);
      shape(ctx, '#ffd54a', `M${f.x0} ${f.y1 - 16}h${f.x1 - f.x0}v5h${f.x0 - f.x1}Z`, { lw: 1.6 });
    },
  },
];

// --- Nuggets ----------------------------------------------------------------

const nugget = (ctx, x, y, r, turn = 0, color = '#e89a34') =>
  at(ctx, x, y, (c) => {
    shape(c, color, `M${-r} 0C${-r * 1.1} ${-r * 0.7} ${-r * 0.4} ${-r} 0 ${-r * 0.8}C${r * 0.6} ${-r * 1.05} ${r * 1.1} ${-r * 0.4} ${r} ${r * 0.1}C${r} ${r * 0.8} ${r * 0.2} ${r * 0.8} ${-r * 0.1} ${r * 0.7}C${-r * 0.7} ${r * 0.9} ${-r} ${r * 0.5} ${-r} 0Z`, { lw: 2.3, shade: [[tint(color, -0.2), rect(-r * 1.2, r * 0.15, r * 2.4, r)], [tint(color, 0.35), oval(r * 0.2, -r * 0.45, r * 0.4, r * 0.18)]] });
    dots(c, tint(color, -0.4), [[-r * 0.4, 0], [r * 0.3, r * 0.2], [r * 0.5, -r * 0.2]], 1.1);
  }, { rotate: turn });

const ingot = (ctx, x, y, w = 26, h = 11) => shape(ctx, GOLD, `M${x} ${y}l4 ${-h}h${w - 8}l4 ${h}Z`, { lw: 2.1, shade: [[GOLD_DARK, rect(x, y - h * 0.4, w, h)], [GOLD_LIGHT, `M${x + 4} ${y - h}h${w - 10}l-1 2.6h${-w + 9}Z`]] });

const shine = (ctx, x, y, s) => shape(ctx, '#ffffff', `M${x} ${y - s}q${s * 0.15} ${s * 0.85} ${s} ${s}q${-s * 0.85} ${s * 0.15} ${-s} ${s}q${-s * 0.15} ${-s * 0.85} ${-s} ${-s}q${s * 0.85} ${-s * 0.15} ${s} ${-s}Z`, { lw: 1.3 });

export const nuggets = [
  {
    hull(ctx) {
      // Open lid at the back, nuggets spilling out
      shape(ctx, '#ffd54a', 'M-96 -34L-116 -78L-90 -84L-74 -34Z', { lw: 2.9, shade: [['#e0a51c', 'M-120 -76l12 -4l20 50h-14Z']] });
      nugget(ctx, -84, -42, 12, -0.3);
      nugget(ctx, -70, -39, 9, 0.5, '#d9862c');
      nugget(ctx, -78, -55, 10, 0.9);
      shape(ctx, '#e2412e', 'M-100 -34H100L92 15Q0 21 -92 15Z', {
        lw: 3.2,
        shade: [
          ['#ffffff', 'M-84 -40h22l2 60h-20ZM-40 -40h22l1 60h-20ZM4 -40h22l-2 60h-20ZM48 -40h22l-5 60h-20ZM92 -40h20l-8 60h-18Z'],
          ['#00000026', 'M-104 0H104V22H-104Z'],
        ],
      });
      shape(ctx, '#ffd54a', oval(0, -9, 25, 16), { lw: 2.8 });
      nugget(ctx, 0, -8, 13, 0.1);
      shape(ctx, '#f7c55f', rect(-101, -36, 202, 6), { lw: 2.6 });
      line(ctx, 'M-70 -36v5M-36 -36v5M30 -36v5M66 -36v5', { lw: 1.4 });
    },
    front(ctx, f) {
      // Dipping sauce tub
      shape(ctx, '#ffffff', `M${f.x0 - 1} ${f.y0 + 6}H${f.x1 + 1}L${f.x1 - 1} ${f.y1}H${f.x0 + 1}Z`, { lw: 2.5, shade: [['#d6dde6', rect(f.x0 - 2, f.y0, 6, 40)], ['#e2412e', rect(f.x0 - 2, f.y0 + 14, 22, 6)]] });
      shape(ctx, '#e8501f', `M${f.x0 - 3} ${f.y0 + 7}q2 -8 7 -5q5 -5 9 0q4 -1 4 5q0 4 -3 3q0 7 -3 7t-3 -6q-5 1 -11 -1Z`, { lw: 2.3, shade: [['#ff8a55', oval(f.x0 + 6, f.y0 + 4, 4, 1.6)]] });
    },
  },
  {
    hull(ctx) {
      flag(ctx, -92, DECK, 86, '#b3203a', { w: 32, emblem: (x, y) => nugget(ctx, x, y - 1, 5) });
      shape(ctx, GOLD, 'M-101 -34H100C102 -18 98 2 86 16H-86C-98 4 -102 -14 -101 -34Z', {
        lw: 3.2,
        shade: [[GOLD_DARK, 'M-106 0Q0 10 106 0V22H-106Z'], [GOLD_LIGHT, 'M-106 -26H106v4h-212Z']],
      });
      line(ctx, 'M-62 -26V14M-22 -26V16M18 -26V16M58 -26V14', { lw: 2 });
      dots(ctx, '#8a5a06', [[-68, -16], [-56, -16], [-28, -16], [-16, -16], [12, -16], [24, -16], [52, -16], [64, -16], [-68, 4], [-56, 4], [-28, 5], [-16, 5], [12, 5], [24, 5], [52, 4], [64, 4]], 1.8);
      gem(ctx, -42, -7, 8);
      gem(ctx, -2, -7, 9, '#ff6b8b');
      gem(ctx, 38, -7, 8);
      gem(ctx, 80, -9, 6, '#7ddc6a');
      shape(ctx, '#b3203a', rect(-101, -36, 202, 7), { lw: 2.6, shade: [['#e04a63', rect(-101, -36, 202, 2.4)]] });
      shine(ctx, -84, -14, 7);
    },
    tower(ctx, t) {
      shape(ctx, GOLD_DARK, rect(t.x0, t.y0, t.x1 - t.x0, t.y1 - t.y0), { lw: 2.8 });
      const w = (t.x1 - t.x0) / 2;
      for (let row = 0; row < 5; row++) {
        const y = t.y1 - row * 11.6;
        if (row % 2) ingot(ctx, t.x0 + w / 2 + 1, y, w), shape(ctx, GOLD, `M${t.x0} ${y}v-11h${w / 2 - 2}l3 11Z`, { lw: 2.1, shade: [[GOLD_DARK, rect(t.x0, y - 5, w, 6)]] }), shape(ctx, GOLD, `M${t.x1} ${y}v-11h${-w / 2 + 3}l-3 11Z`, { lw: 2.1, shade: [[GOLD_DARK, rect(t.x1 - w, y - 5, w, 6)]] });
        else ingot(ctx, t.x0, y, w), ingot(ctx, t.x0 + w, y, w);
      }
      ledge(ctx, '#b3203a', t, { h: 6 });
      shine(ctx, t.x1 - 8, t.y0 + 24, 6);
    },
    upper(ctx, u) {
      shape(ctx, GOLD, rect(u.x0, u.y0 + 3, 8, u.y1 - u.y0 - 3), { lw: 2.3, shade: [[GOLD_DARK, rect(u.x0, u.y0, 3, 40)]] });
      gem(ctx, u.x0 + 4, u.y0 + 1, 5);
    },
    front(ctx, f) {
      const h = (f.y1 - f.y0 - 8) / 3;
      for (let i = 0; i < 3; i++) shape(ctx, GOLD, `M${f.x0 - 1.5} ${f.y1 - i * h}l2 ${-h}h14l2 ${h}Z`, { lw: 2.1, shade: [[GOLD_DARK, rect(f.x0 - 2, f.y1 - i * h - h * 0.4, 22, h)]] });
      gem(ctx, (f.x0 + f.x1) / 2, f.y0 + 5, 7.5);
    },
  },
  {
    hull(ctx) {
      // Radar arch topped with a monster diamond
      line(ctx, 'M-96 -34L-98 -148M-72 -118L-98 -148', { lw: 8 });
      line(ctx, 'M-96 -34L-98 -148M-72 -118L-98 -148', { lw: 4, stroke: GOLD });
      gem(ctx, -94, -166, 23);
      shine(ctx, -78, -182, 10);
      shape(ctx, '#ffffff', 'M-104 -46Q-100 -34 -88 -34H92C104 -36 114 -40 122 -46C116 -18 98 10 74 17H-84C-100 8 -108 -20 -104 -46Z', {
        lw: 3.3,
        shade: [[GOLD, 'M-110 -14C-20 -4 60 -8 130 -30V22H-110Z'], [GOLD_DARK, 'M-110 4Q10 14 118 -4V22H-110Z'], [GOLD_LIGHT, 'M-110 -14C-20 -4 60 -8 130 -30v4C60 -4 -20 0 -110 -10Z']],
      });
      for (const x of [-70, -44, -18, 8]) shape(ctx, '#2f9be8', oval(x, -19, 6, 4.5), { lw: 2.2, shade: [['#ffffffaa', oval(x - 2, -21, 2.4, 1.4)]] });
      for (const [x, y, r] of [[-56, 3, 6], [-16, 5, 7], [26, 4, 6], [62, -3, 5]]) gem(ctx, x, y, r);
      deckPlanks(ctx, '#c98a4c', -92, 94, DECK, 5);
      shine(ctx, 44, -4, 7);
    },
    tower(ctx, t) {
      shape(ctx, GOLD, `M${t.x0} ${t.y0}H${t.x1}L${t.x1 + 8} ${t.y1}H${t.x0 - 4}Z`, { lw: 3, shade: [[GOLD_DARK, `M${t.x0 - 8} ${t.y0 - 4}h18v100h-20Z`], [GOLD_LIGHT, rect(t.x1 - 5, t.y0, 4, 90)]] });
      shape(ctx, '#ffffff', `M${t.x0 - 2} ${t.y0 + 44}H${t.x1 + 5}v8H${t.x0 - 3}Z`, { lw: 2.2 });
      shape(ctx, '#4cc6f0', `M${t.x0 + 9} ${t.y0 + 17}H${t.x1 + 1}l3 20H${t.x0 + 9}Z`, { lw: 2.5, shade: [['#ffffffaa', `M${t.x0 + 26} ${t.y0 + 14}h9l-8 26h-9Z`]] });
      for (const x of [t.x0 + 15, t.x0 + 32, t.x0 + 49]) shape(ctx, '#4cc6f0', oval(x, t.y0 + 65, 6), { lw: 2.3, shade: [['#ffffffcc', oval(x - 2, t.y0 + 63, 2)]] });
      ledge(ctx, '#ffffff', t, { over: 6, h: 7 });
    },
    upper(ctx, u) {
      shape(ctx, GOLD, rect(u.x0 + 1, u.y0 + 6, 6, u.y1 - u.y0 - 6), { lw: 2.2 });
      gem(ctx, u.x0 + 4, u.y0 + 5, 6.5);
    },
    front(ctx, f) {
      shape(ctx, GOLD, `M${f.x0 - 1} ${f.y1}V${f.y0 + 16}H${f.x1 + 1}V${f.y1}Z`, { lw: 2.5, shade: [[GOLD_DARK, rect(f.x0 - 2, f.y0, 6, 60)]] });
      gem(ctx, f.x0 + 4, f.y0 + 11, 7, '#ff6b8b');
      gem(ctx, f.x1 - 4, f.y0 + 12, 7, '#7ddc6a');
      gem(ctx, (f.x0 + f.x1) / 2, f.y0 + 7, 9);
      line(ctx, `M${f.x0 + 1} ${f.y1 - 12}h15`, { lw: 1.8 });
    },
  },
];

// --- Lama -------------------------------------------------------------------

const WEAVE = ['#e0457b', '#ffd54a', '#2bb5a8', '#ff8b3d', '#6a3fb0'];

/** A woven cloth with zigzags and a tassel fringe. */
function cloth(ctx, x, y, w, h, { fringe = 6 } = {}) {
  const band = h / 4;
  let tassels = '';
  for (let i = x + 3; i < x + w; i += 6) tassels += `M${i} ${y + h}v${fringe}`;
  line(ctx, tassels, { lw: 3.6 });
  line(ctx, tassels, { lw: 1.7, stroke: '#ffd54a' });
  shape(ctx, WEAVE[0], rect(x, y, w, h), {
    lw: 2.4,
    shade: [1, 2, 3].map((i) => [WEAVE[i], rect(x, y + band * i, w, band)]),
  });
  let zig = `M${x} ${y + h / 2 + 3}`;
  for (let i = x, up = true; i < x + w; i += 6, up = !up) zig += `L${Math.min(i + 6, x + w)} ${y + h / 2 + (up ? -3 : 3)}`;
  line(ctx, zig, { lw: 1.9, stroke: '#fff3d6' });
}

function llamaStatue(ctx, x, y, s, gold = GOLD) {
  at(ctx, x, y, (c) => {
    const dark = tint(gold, -0.25);
    shape(c, gold, 'M-22 0C-20 -30 -22 -52 -20 -66C-22 -84 -12 -94 0 -92C10 -92 14 -86 16 -82C30 -82 38 -76 36 -66C34 -58 20 -57 12 -58C12 -36 18 -18 22 0Z', { lw: 3 / s, shade: [[dark, 'M-26 4V-96h14q-4 50 0 100Z'], [tint(gold, 0.55), oval(6, -86, 7, 2.6)]] });
    for (const e of [-12, 0]) shape(c, gold, `M${e - 5} -88q-3 -18 4 -26q8 8 6 26Z`, { lw: 2.8 / s, shade: [[dark, `M${e - 6} -86v-30h5v30Z`]] });
    shape(c, '#2bb5a8', oval(8, -76, 4.5), { lw: 2.2 / s });
    shape(c, INK, oval(31, -72, 1.8, 2.4), { lw: 0 });
    line(c, 'M24 -63q6 2 11 -2', { lw: 2.2 / s });
    shape(c, '#e0457b', 'M-20 -50q16 6 33 0v8q-16 6 -34 0Z', { lw: 2.2 / s });
    shape(c, '#2bb5a8', 'M-21 -36q18 6 36 0l1 7q-18 6 -37 0Z', { lw: 2.2 / s });
  }, { sx: s });
}

export const lama = [
  {
    hull(ctx) {
      // Totora reed boat with a poncho thrown over it
      shape(ctx, '#e3bd62', 'M-104 -62C-112 -44 -100 -34 -84 -34H84C96 -34 104 -38 108 -46C112 -20 92 14 60 16H-62C-98 14 -118 -22 -104 -62Z', {
        lw: 3.2,
        shade: [['#b98a33', 'M-116 -2Q0 14 116 -4V24H-116Z'], ['#f7dc94', 'M-90 -33H92v4h-182Z']],
      });
      line(ctx, 'M-98 -20Q0 -10 100 -22M-92 -6Q0 4 92 -8', { lw: 1.8 });
      for (const x of [-88, -66, 70, 88]) line(ctx, `M${x} -33q-4 22 2 44`, { lw: 4.4 }), line(ctx, `M${x} -33q-4 22 2 44`, { lw: 2, stroke: '#8a5a26' });
      shape(ctx, '#e3bd62', 'M-104 -58q-10 -12 0 -20q10 4 6 18Z', { lw: 2.7 });
      line(ctx, 'M-110 -62l14 1', { lw: 3.4, stroke: '#e0457b' });
      cloth(ctx, -54, DECK, 110, 30, { fringe: 7 });
      deckPlanks(ctx, '#f7dc94', -90, 92, DECK - 1, 5);
    },
    front(ctx, f) {
      // Curled reed prow wrapped in yarn
      shape(ctx, '#e3bd62', `M${f.x0} ${f.y1}C${f.x0 - 1} ${f.y0 + 18} ${f.x0 + 1} ${f.y0 + 1} ${f.x0 + 9} ${f.y0}C${f.x1 + 3} ${f.y0 + 1} ${f.x1 + 2} ${f.y0 + 10} ${f.x1 - 3} ${f.y0 + 11}C${f.x1 + 1} ${f.y0 + 18} ${f.x1} ${f.y1 - 8} ${f.x1 + 2} ${f.y1}Z`, { lw: 2.6, shade: [['#b98a33', rect(f.x0 - 3, f.y0, 7, 50)]] });
      for (const [y, c] of [[14, WEAVE[0]], [19, WEAVE[2]]]) shape(ctx, c, rect(f.x0 - 0.5, f.y0 + y, 14.5, 4.6), { lw: 1.8 });
    },
  },
  {
    hull(ctx) {
      flag(ctx, -93, DECK, 92, '#e0457b', { w: 34, emblem: (x, y) => shape(ctx, GOLD, oval(x, y, 4), { lw: 1.6 }) });
      shape(ctx, '#a7a08f', 'M-102 -34H102L98 -16L94 2L82 17H-84L-95 2L-99 -16Z', {
        lw: 3.2,
        shade: [['#7f7867', 'M-108 -2H108V22H-108Z'], ['#c9c3b2', 'M-104 -34H104v5h-208Z']],
      });
      // Tight-fitted Inca stonework: no two joints line up
      line(ctx, 'M-100 -17H-62L-58 -13H-18L-14 -18H30L34 -14H66L70 -18H99M-96 0H-40L-36 4H8L12 -1H52L56 3H94M-74 -34V-17M-38 -34V-13M-2 -34V-17M40 -34V-14M76 -34V-18M-82 -17V0M-50 -13V0M-24 -13V4M14 -18V-1M48 -14V-1M84 -18V3M-62 0V16M-16 4V17M30 -1V17M70 3V16', { lw: 2 });
      for (const [x, w] of [[-86, 18], [-30, 14], [22, 20]]) shape(ctx, '#6fb544', `M${x} -33q3 -7 6 -1q3 -8 6 0q3 -6 ${w - 12} 1q-2 7 -5 3q-3 6 -6 0q-4 4 -7 -3Z`, { lw: 1.8 });
      cloth(ctx, 40, -31, 28, 26, { fringe: 5 });
    },
    tower(ctx, t) {
      block(ctx, '#b8b19f', t, { flare: 4 });
      line(ctx, `M${t.x0 - 1} ${t.y0 + 20}H${t.x0 + 26}l3 4H${t.x1 + 1}M${t.x0 - 2} ${t.y0 + 40}H${t.x0 + 12}M${t.x1 - 12} ${t.y0 + 42}H${t.x1 + 3}M${t.x0 + 18} ${t.y0 + 6}V${t.y0 + 20}M${t.x0 + 38} ${t.y0 + 6}V${t.y0 + 24}M${t.x0 + 9} ${t.y0 + 20}V${t.y0 + 40}`, { lw: 1.9 });
      shape(ctx, '#3d352a', `M-65 ${t.y1}L-62 ${t.y1 - 28}H-49L-46 ${t.y1}Z`, { lw: 2.5 });
      shape(ctx, GOLD, oval(-55.5, t.y1 - 12, 5.5), { lw: 2 });
      line(ctx, `M-55.5 ${t.y1 - 20}v3M-55.5 ${t.y1 - 7}v3M-63 ${t.y1 - 12}h2M-50 ${t.y1 - 12}h2`, { lw: 1.6, stroke: GOLD });
      ledge(ctx, '#d6d0bf', t, { over: 5, h: 7 });
    },
    upper(ctx, u) {
      shape(ctx, '#b8b19f', rect(u.x0, u.y0, 8, u.y1 - u.y0), { lw: 2.3, shade: [['#8f8877', rect(u.x0, u.y0, 3, 40)], [WEAVE[0], rect(u.x0, u.y0 + 4, 8, 4.4)]] });
    },
    front(ctx, f) {
      // Standing stone carved with a llama
      shape(ctx, '#b8b19f', `M${f.x0 - 1} ${f.y1}V${f.y0 + 6}q0 -6 7.5 -6t8 6V${f.y1}Z`, { lw: 2.6, shade: [['#8f8877', rect(f.x0 - 2, f.y0, 6, 50)]] });
      line(ctx, `M${f.x0 + 5} ${f.y1 - 5}v-9h6v9M${f.x0 + 11} ${f.y1 - 14}v-10h4M${f.x0 + 11} ${f.y1 - 24}v-4`, { lw: 2.2, stroke: '#5a5446' });
      shape(ctx, WEAVE[3], rect(f.x0 - 1, f.y0 + 7, 16, 3.6), { lw: 1.5 });
    },
  },
  {
    hull(ctx) {
      llamaStatue(ctx, -92, -146, 1.08);
      shape(ctx, '#b8b19f', rect(-110, -146, 38, 112), { lw: 2.9, shade: [['#8f8877', rect(-112, -146, 13, 116)]] });
      bricks(ctx, -110, -146, -72, DECK, { row: 13, brick: 15 });
      shape(ctx, '#d6d0bf', rect(-115, -150, 48, 8), { lw: 2.5 });
      shape(ctx, '#a7a08f', 'M-104 -34H102V-18H96V0H88V17H-90V0H-98V-18H-104Z', { lw: 3.2, shade: [['#7f7867', 'M-108 -1H108V22H-108Z'], ['#c9c3b2', 'M-104 -34H104v4h-208Z']] });
      line(ctx, 'M-98 -18H96M-90 0H88', { lw: 2.2 });
      shape(ctx, GOLD, rect(-96, -17, 190, 15), { lw: 2.3, shade: [[GOLD_DARK, rect(-96, -7, 190, 6)]] });
      // Stepped frieze
      let steps = '';
      for (let x = -90; x < 84; x += 22) steps += `M${x} -5v-4h4v-4h8v4h4v4`;
      line(ctx, steps, { lw: 2.2, stroke: '#a33a16' });
      deckPlanks(ctx, '#d6d0bf', -103, 101, DECK, 6);
    },
    tower(ctx, t) {
      // Three golden steps up to the sanctuary
      const h = (t.y1 - t.y0) / 3;
      [[7, 2], [3, 1], [0, 0]].forEach(([grow, i]) => {
        const y = t.y0 + h * i;
        shape(ctx, GOLD, rect(t.x0 - grow, y, t.x1 - t.x0 + grow * 2, h), { lw: 2.7, shade: [[GOLD_DARK, rect(t.x0 - grow, y, 13 + grow, h)], [GOLD_LIGHT, rect(t.x0 - grow, y, 80, 3)]] });
      });
      shape(ctx, '#7a2d12', `M-67 ${t.y1}L-63 ${t.y1 - 34}H-49L-45 ${t.y1}Z`, { lw: 2.5 });
      shape(ctx, WEAVE[2], `M-63 ${t.y1 - 34}h14l1 8h-16Z`, { lw: 1.8 });
      const sy = t.y0 + 26;
      let rays = '';
      for (let i = 0; i < 12; i++) rays += `M${(-56 + Math.cos((i * Math.PI) / 6) * 11).toFixed(1)} ${(sy + Math.sin((i * Math.PI) / 6) * 11).toFixed(1)}L${(-56 + Math.cos((i * Math.PI) / 6) * 16).toFixed(1)} ${(sy + Math.sin((i * Math.PI) / 6) * 16).toFixed(1)}`;
      line(ctx, rays, { lw: 2.4, stroke: '#a33a16' });
      shape(ctx, '#ff8b3d', oval(-56, sy, 9), { lw: 2.2 });
      dots(ctx, INK, [[-59, sy - 1], [-53, sy - 1]], 1.4);
      line(ctx, `M-59.5 ${sy + 3.5}q3.5 2.5 7 0`, { lw: 1.6 });
      ledge(ctx, '#e0457b', t, { over: 4, h: 6 });
    },
    upper(ctx, u) {
      shape(ctx, GOLD, `M${u.x0} ${u.y1}V${u.y0 + 8}h2v-4h2v-4h4V${u.y1}Z`, { lw: 2.3, shade: [[GOLD_DARK, rect(u.x0, u.y0, 3, 40)]] });
    },
    front(ctx, f) {
      const x = (f.x0 + f.x1) / 2;
      shape(ctx, '#b8b19f', `M${f.x0} ${f.y1}L${f.x0 + 3} ${f.y0 + 18}H${f.x1 - 3}L${f.x1} ${f.y1}Z`, { lw: 2.5, shade: [['#8f8877', rect(f.x0 - 1, f.y0, 7, 60)]] });
      let sun = '';
      for (let i = 0; i < 20; i++) {
        const r = i % 2 ? 7.5 : 11;
        const a = (i * Math.PI) / 10;
        sun += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)} ${(f.y0 + 11 + Math.sin(a) * r).toFixed(1)}`;
      }
      shape(ctx, GOLD, `${sun}Z`, { lw: 2.3 });
      shape(ctx, '#ff8b3d', oval(x, f.y0 + 11, 4.5), { lw: 1.8 });
    },
  },
];
