import { INK, line, oval, rect, round, shape, star } from '../ink.js';
import { DECK, block, bricks, crystal, deckPlanks, dots, flag, ledge, window_ } from './parts.js';

const GOLD = '#ffd54a';

// --- Wizard -----------------------------------------------------------------

const book = (ctx, x, w, y0, color, band = GOLD) => {
  shape(ctx, color, round(x, y0, w, DECK - y0, 2), { lw: 2.2, shade: [['#00000030', rect(x, y0, w * 0.35, 90)]] });
  shape(ctx, band, rect(x, y0 + 5, w, 3), { lw: 1.3 });
  shape(ctx, band, rect(x, DECK - 8, w, 3), { lw: 1.3 });
};

const runes = (ctx, spots, color = '#8ff0ff') => {
  for (const [x, y, kind] of spots) {
    line(ctx, [`M${x} ${y + 5}v-10l5 4l-5 3`, `M${x - 3} ${y - 5}l6 10M${x + 3} ${y - 5}l-6 10`, `M${x} ${y - 5}v10M${x - 4} ${y - 2}h8`][kind], { lw: 2.2, stroke: color });
  }
};

export const wizard = [
  {
    hull(ctx) {
      // One enormous closed spellbook, lying flat.
      shape(ctx, '#5a2fd0', round(-100, 4, 200, 11, 4), { lw: 3 });
      shape(ctx, '#fff1cf', 'M-92 -27H95V6H-92Z', { lw: 2.6, shade: [['#e6cf9c', rect(-94, -4, 190, 12)]] });
      line(ctx, 'M-78 -21H93M-80 -16H94M-78 -11H92M-80 -6H94M-78 -1H93', { lw: 1.3, stroke: '#c9ab6d' });
      shape(ctx, '#7c4dff', 'M-100 -26Q-100 -34 -92 -34H96V-26H-88Q-92 -10 -88 6H100V14H-92Q-101 14 -101 4Z', {
        lw: 3,
        shade: [['#5a2fd0', 'M-104 -40h13q-5 26 -1 60h-14Z'], ['#a98bff', rect(-92, -34, 190, 2.6)]],
      });
      for (const y of [-20, -8, 3]) shape(ctx, GOLD, round(-102, y, 11, 4.5, 1.5), { lw: 1.7 });
      for (const [x, y, s] of [[96, -34, 1], [96, 14, -1]]) shape(ctx, GOLD, `M${x - 16} ${y}h17v${8 * s}h-9Z`, { lw: 2 });
      shape(ctx, '#e2412e', 'M20 -26h11v41l-5.5 -6l-5.5 6Z', { lw: 2.2, shade: [['#a51f17', rect(18, -26, 6, 50)]] });
      shape(ctx, GOLD, star(25.5, -14, 4), { lw: 1.2 });
      // Candle at the back
      shape(ctx, '#fff6df', 'M-92 -34v-15q4 -4 9 0v15Z', { lw: 2.2 });
      shape(ctx, '#ffb52e', 'M-87.5 -51q-6 -6 0 -14q6 8 0 14Z', { lw: 1.9, shade: [['#fff7b8', oval(-87.5, -54, 1.8, 3)]] });
      shape(ctx, '#b7862f', round(-96, -37, 17, 4, 2), { lw: 2 });
    },
    front(ctx, f) {
      book(ctx, f.x0, 6, f.y0 + 3, '#2850b8');
      book(ctx, f.x0 + 6, 8, f.y0, '#c23b6b');
    },
  },
  {
    hull(ctx) {
      // Telescope and armillary sphere behind the observatory
      line(ctx, 'M-95 -34L-97 -148M-108 -34L-97 -110', { lw: 6 });
      line(ctx, 'M-95 -34L-97 -148M-108 -34L-97 -110', { lw: 2.6, stroke: '#b7862f' });
      shape(ctx, GOLD, 'M-122 -138L-80 -178L-70 -168L-114 -128Z', { lw: 2.7, shade: [['#d99a2b', 'M-122 -132l8 8L-68 -166l-5 -5Z']] });
      shape(ctx, '#7c4dff', 'M-84 -177L-70 -192L-55 -176L-70 -164Z', { lw: 2.7, shade: [['#a98bff', 'M-84 -177L-70 -192l5 5L-79 -172Z']] });
      line(ctx, 'M-70 -192q11 4 15 16', { lw: 3.4, stroke: '#9fe8ff' });
      shape(ctx, '#3a2a6b', 'M-100 -34H100C98 -12 88 6 70 16H-70C-88 6 -98 -12 -100 -34Z', {
        lw: 3,
        shade: [['#2a1c52', 'M-104 -6Q0 8 104 -6V20H-104Z'], [GOLD, rect(-104, -24, 208, 4)]],
      });
      deckPlanks(ctx, '#8a63d8', -101, 101);
      shape(ctx, '#ffe9a0', 'M-40 -8a8 8 0 1 0 7 10a6.5 6.5 0 1 1 -7 -10Z', { lw: 1.8 });
      for (const [x, y, r] of [[-12, -4, 4], [6, 4, 3], [26, -6, 5], [52, 2, 3.5], [-66, -8, 3.5], [74, -8, 3]]) shape(ctx, GOLD, star(x, y, r), { lw: 1.3 });
      line(ctx, 'M-12 -4L6 4L26 -6L52 2', { lw: 1.2, stroke: '#ffe9a088' });
    },
    tower(ctx, t) {
      block(ctx, '#6d7bd0', t, { flare: 2 });
      bricks(ctx, t.x0, t.y0 + 8, t.x1, t.y1);
      window_(ctx, (t.x0 + t.x1) / 2, t.y1 - 12, 18, 27);
      ledge(ctx, GOLD, t);
    },
    upper(ctx, u) {
      shape(ctx, GOLD, rect(u.x0, u.y0, 8, u.y1 - u.y0), { lw: 2.4 });
      shape(ctx, '#7c4dff', oval(u.x0 + 4, u.y0 + 5, 3), { lw: 1.5 });
    },
    front(ctx, f) {
      shape(ctx, '#5866b8', `M${f.x0 - 2} ${f.y1}L${f.x0} ${f.y0 + 5}L${f.x0 + 8} ${f.y0}L${f.x1} ${f.y0 + 6}L${f.x1 + 2} ${f.y1}Z`, { lw: 2.6, shade: [['#8794e0', `M${f.x0 + 9} ${f.y0}h9v50h-7Z`]] });
      runes(ctx, [[f.x0 + 7, f.y0 + 14, 0], [f.x0 + 7, f.y0 + 27, 1]]);
    },
  },
  {
    hull(ctx) {
      // Rear spire
      block(ctx, '#8f8fc4', { x0: -99, x1: -74, y0: -196, y1: DECK });
      bricks(ctx, -99, -196, -74, DECK, { row: 12, brick: 13 });
      window_(ctx, -86, -160, 10, 20);
      shape(ctx, '#7c4dff', 'M-106 -194Q-92 -216 -86 -250Q-80 -216 -67 -194Q-86 -186 -106 -194Z', { lw: 3, shade: [['#5a2fd0', 'M-108 -186Q-94 -214 -86 -252l-1 0Q-88 -210 -94 -186Z']] });
      shape(ctx, GOLD, star(-86, -212, 4.5), { lw: 1.3 });
      shape(ctx, GOLD, 'M-107 -197q21 8 42 0v6q-21 8 -42 0Z', { lw: 2.2 });
      flag(ctx, -86, -248, 22, '#ff5fa2', { w: 24 });
      // Floating rock base
      shape(ctx, '#7a7fae', 'M-100 -34H100L95 -14L80 -2L72 14L40 10L18 18L-14 12L-44 18L-70 10L-90 -2Z', {
        lw: 3,
        shade: [['#565b8a', 'M-104 0L-60 -8L-20 0L20 -8L60 0L104 -10V22H-104Z'], ['#a3a8d4', rect(-104, -34, 210, 5)]],
      });
      line(ctx, 'M-60 -26l6 12l-5 8M36 -26l-6 10M84 -24l-8 10', { lw: 1.8 });
      runes(ctx, [[-34, -8, 0], [-8, -4, 1], [16, -9, 2], [56, -4, 0], [-78, -12, 2]], '#8ff0ff');
      deckPlanks(ctx, '#b8bbe0', -101, 101, DECK, 7);
    },
    tower(ctx, t) {
      block(ctx, '#a3a3d6', t, { flare: 3 });
      bricks(ctx, t.x0 - 1, t.y0 + 8, t.x1 + 1, t.y1, { row: 12 });
      window_(ctx, (t.x0 + t.x1) / 2 + 2, t.y0 + 38, 14, 22);
      shape(ctx, '#7a4320', `M-68 ${DECK}v-20a12 12 0 0 1 24 0v20Z`, { lw: 2.6, shade: [['#5a2c12', rect(-70, -70, 10, 40)]] });
      line(ctx, `M-60 ${DECK}v-30M-52 ${DECK}v-30`, { lw: 1.4 });
      dots(ctx, GOLD, [[-48, -46]], 1.9, 1.2);
      shape(ctx, '#7c4dff', `M${t.x0 + 2} ${t.y0 + 7}h13v26l-6.5 -6l-6.5 6Z`, { lw: 2, shade: [[GOLD, star(t.x0 + 8.5, t.y0 + 17, 4)]] });
      ledge(ctx, '#d3d5f2', t, { over: 5, h: 8 });
    },
    upper(ctx, u) {
      shape(ctx, '#b9bbe6', `M${u.x0} ${u.y1}V${u.y0}h8V${u.y1}Z`, { lw: 2.4, shade: [['#8f8fc4', rect(u.x0, u.y0, 3, 40)]] });
      line(ctx, `M${u.x0} ${u.y0 + 9}h8`, { lw: 1.5 });
      shape(ctx, GOLD, oval(u.x0 + 4, u.y0 - 2, 3.2), { lw: 1.8 });
    },
    front(ctx, f) {
      block(ctx, '#a3a3d6', f, { lw: 2.6 });
      bricks(ctx, f.x0, f.y0 + 8, f.x1, f.y1, { row: 10, brick: 11 });
      shape(ctx, '#d3d5f2', `M${f.x0 - 2} ${f.y0 + 9}V${f.y0}h6v4h4.5v-4h4.5v4h4v-4h2v9Z`, { lw: 2.2 });
      crystal(ctx, f.x0 + 8, f.y1 - 8, 8, 17, '#7fd8ff');
    },
  },
];

// --- Boot -------------------------------------------------------------------

const roundShield = (ctx, x, y, r, a, b) => {
  shape(ctx, a, oval(x, y, r), { lw: 2.3, shade: [[b, `M${x} ${y - r}v${r}h${r}v${r}h${-r}v${-r}h${-r}v${-r}Z`]] });
  shape(ctx, '#d5dbe2', oval(x, y, r * 0.3), { lw: 1.7 });
};

const bigBoot = (ctx, x, color, dark, sole) => {
  // Low, laced and toe-forward.
  shape(ctx, color, `M${x} -31H${x + 44}C${x + 52} -20 ${x + 66} -22 ${x + 82} -17C${x + 97} -12 ${x + 98} -2 ${x + 96} 5H${x}Z`, {
    lw: 3,
    shade: [[dark, `M${x - 4} -36h16q-3 20 1 46h-20Z`], ['#d5dbe2', `M${x + 74} -26q-4 14 0 34h30v-34Z`], ['#a9b3bd', `M${x + 74} -4h30v12h-30Z`]],
  });
  shape(ctx, sole, `M${x - 2} 4H${x + 98}q2 9 -4 11H${x + 34}l-4 -4h-8l-3 4H${x + 2}q-5 -4 -4 -11Z`, { lw: 2.8 });
  line(ctx, `M${x + 38} -26l12 -3M${x + 42} -19l13 -4M${x + 49} -13l12 -5`, { lw: 3, stroke: '#ffe9b0' });
};

export const boot = [
  {
    hull(ctx) {
      bigBoot(ctx, -100, '#c23b22', '#8f2411', '#3a2016');
      bigBoot(ctx, 2, '#a8652f', '#7a451a', '#3a2016');
      deckPlanks(ctx, '#d9a45c');
      for (const x of [-60, 36]) shape(ctx, '#f3e2b8', round(x, -37, 8, 14, 2), { lw: 2, shade: [['#cfae70', rect(x, -30, 8, 3)]] });
      flag(ctx, -93, DECK, 50, '#d9482b', { w: 28 });
    },
    front(ctx, f) {
      shape(ctx, '#7a4a26', rect(f.x0 + 3, f.y0 + 12, 5, 20), { lw: 2.2 });
      shape(ctx, '#c23b22', `M${f.x0 + 7} ${f.y0}C${f.x1 + 3} ${f.y0 + 6} ${f.x1 + 3} ${f.y1 - 6} ${f.x0 + 7} ${f.y1}C${f.x0 - 3} ${f.y1 - 6} ${f.x0 - 3} ${f.y0 + 6} ${f.x0 + 7} ${f.y0}Z`, { lw: 2.6, shade: [['#fff3d6', `M${f.x0 - 3} ${f.y0 + 11}h22v10h-22Z`]] });
      shape(ctx, '#d5dbe2', oval(f.x0 + 7, f.y0 + 16, 3.6), { lw: 1.9 });
    },
  },
  {
    hull(ctx) {
      // Mast and striped sail, well behind the platform
      line(ctx, 'M-91 -34V-176', { lw: 7 });
      line(ctx, 'M-91 -34V-176', { lw: 3, stroke: '#a8703c' });
      shape(ctx, '#fff3d6', 'M-112 -166H-66Q-56 -138 -66 -112H-112Q-104 -138 -112 -166Z', {
        lw: 2.8,
        shade: [['#d9482b', 'M-104 -170h10q8 30 0 62h-10q8 -30 0 -62ZM-84 -170h10q8 30 0 62h-10q8 -30 0 -62Z']],
      });
      line(ctx, 'M-116 -167H-62', { lw: 6 });
      line(ctx, 'M-116 -167H-62', { lw: 2.4, stroke: '#a8703c' });
      // Longship hull with a steel toe-cap ram
      shape(ctx, '#9a5a2a', 'M-104 -58C-98 -40 -92 -34 -80 -34H84C92 -34 98 -30 100 -24L96 2C84 14 60 17 30 17H-40C-76 17 -98 2 -104 -58Z', {
        lw: 3.2,
        shade: [['#6b3a16', 'M-110 -2Q0 12 110 -4V24H-110Z'], ['#c17a40', rect(-100, -34, 200, 4)]],
      });
      line(ctx, 'M-94 -18Q0 -12 98 -18M-88 -4Q0 3 96 -4', { lw: 1.8 });
      shape(ctx, '#d5dbe2', 'M74 -14C92 -20 116 -10 116 0C114 10 92 13 72 10Q82 -2 74 -14Z', { lw: 3, shade: [['#98a3ae', 'M66 1h54v14h-54Z'], ['#ffffffaa', 'M88 -11q12 0 18 6q-10 -2 -18 0Z']] });
      dots(ctx, '#5f6a75', [[80, -8], [82, 4]], 1.9);
      const colors = [['#d9482b', '#fff3d6'], ['#2f6fb5', GOLD], ['#3f8a45', '#fff3d6'], ['#d9482b', GOLD], ['#2f6fb5', '#fff3d6']];
      colors.forEach(([a, b], i) => roundShield(ctx, -68 + i * 30, -20, 11.5, a, b));
      shape(ctx, '#9a5a2a', 'M-104 -56q-10 -8 -4 -16q9 -2 9 6q-3 4 -6 1', { lw: 2.6 });
    },
    tower(ctx, t) {
      block(ctx, '#b87a42', t, { flare: 2 });
      line(ctx, `M${t.x0 + 14} ${t.y0 + 6}V${t.y1}M${t.x0 + 28} ${t.y0 + 6}V${t.y1}M${t.x0 + 42} ${t.y0 + 6}V${t.y1}`, { lw: 1.7 });
      shape(ctx, '#6b3a16', `M${t.x0 - 2} ${t.y0 + 12}h60v6h-60ZM${t.x0 - 2} ${t.y1 - 12}h60v6h-60Z`, { lw: 2 });
      roundShield(ctx, (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2 + 2, 14, '#d9482b', GOLD);
      ledge(ctx, '#d9a45c', t);
    },
    upper(ctx, u) {
      shape(ctx, '#c17a40', `M${u.x0} ${u.y1}V${u.y0 + 5}l4 -6l4 6V${u.y1}Z`, { lw: 2.3 });
    },
    front(ctx, f) {
      // Carved dragon prow
      shape(ctx, '#b87a42', `M${f.x0} ${f.y1}C${f.x0 - 1} ${f.y0 + 26} ${f.x0 + 2} ${f.y0 + 16} ${f.x0} ${f.y0 + 9}C${f.x0} ${f.y0 + 1} ${f.x0 + 10} ${f.y0 - 1} ${f.x0 + 15} ${f.y0 + 4}L${f.x0 + 28} ${f.y0 + 9}Q${f.x0 + 27} ${f.y0 + 14} ${f.x0 + 15} ${f.y0 + 14}C${f.x0 + 14} ${f.y0 + 24} ${f.x1} ${f.y0 + 28} ${f.x1 + 1} ${f.y1}Z`, {
        lw: 2.6,
        shade: [['#8a5426', `M${f.x0 - 3} ${f.y0 + 10}h7q-1 14 1 34h-8Z`]],
      });
      shape(ctx, '#d9482b', `M${f.x0 + 1} ${f.y0 + 8}l-7 -9l9 2l1 -7l6 7Z`, { lw: 2 });
      shape(ctx, '#ffffff', oval(f.x0 + 11, f.y0 + 6, 2.5), { lw: 1.6 });
      dots(ctx, INK, [[f.x0 + 11.6, f.y0 + 6]], 1.1);
      line(ctx, `M${f.x0 + 6} ${f.y0 + 20}h7M${f.x0 + 5} ${f.y0 + 26}h8M${f.x0 + 5} ${f.y0 + 32}h9`, { lw: 1.5 });
    },
  },
  {
    hull(ctx) {
      flag(ctx, -94, -118, 62, '#d9482b', { w: 32 });
      // The whole fortress is one giant boot: the foot is the deck, the shaft is the keep.
      shape(ctx, '#b5402a', 'M-99 -40L-22 -40C-10 -34 40 -36 78 -34C100 -32 108 -14 104 4H-99Z', {
        lw: 3.2,
        shade: [['#7f2413', 'M-104 -44h18q-4 24 2 52h-20Z'], ['#d5dbe2', 'M66 -40Q56 -14 64 8H112V-40Z'], ['#a3adb8', 'M62 -8h50v14h-50Z'], ['#ffffffaa', 'M78 -30q14 2 20 10q-10 -4 -20 -5Z']],
      });
      line(ctx, 'M66 -34Q57 -14 64 4', { lw: 2.6 });
      dots(ctx, '#5f6a75', [[70, -24], [67, -13], [69, -2]], 2);
      line(ctx, 'M-78 -10Q-20 -2 56 -12M-78 -4Q-20 4 58 -6', { lw: 1.8, stroke: '#ffd9a0' });
      shape(ctx, '#3a2016', 'M-102 2H106Q109 13 102 17H-24L-30 10H-48L-54 17H-98Q-105 12 -102 2Z', { lw: 3, shade: [['#5a3420', rect(-104, 2, 214, 4)]] });
      deckPlanks(ctx, '#d9a45c', -30, 92, DECK, 6);
      roundShield(ctx, 6, -14, 9, '#2f6fb5', GOLD);
      roundShield(ctx, 34, -14, 9, '#3f8a45', '#fff3d6');
    },
    tower(ctx, t) {
      shape(ctx, '#c84a30', `M${t.x0 - 6} ${t.y0 + 2}H${t.x1}C${t.x1 - 2} ${t.y0 + 40} ${t.x1 + 1} ${t.y1 - 22} ${t.x1 + 6} ${t.y1 + 2}H${t.x0 - 9}C${t.x0 - 10} ${t.y1 - 40} ${t.x0 - 7} ${t.y0 + 30} ${t.x0 - 6} ${t.y0 + 2}Z`, {
        lw: 3,
        shade: [['#8f2a14', `M${t.x0 - 14} ${t.y0 - 4}h16q-3 40 -2 92h-18Z`], ['#e06a4a', `M${t.x1 - 8} ${t.y0}h12v92h-9Z`]],
      });
      const cx = t.x1 - 15;
      for (let i = 0; i < 4; i++) line(ctx, `M${cx - 10} ${t.y0 + 26 + i * 14}l20 7M${cx + 10} ${t.y0 + 26 + i * 14}l-20 7`, { lw: 4.6 });
      for (let i = 0; i < 4; i++) line(ctx, `M${cx - 10} ${t.y0 + 26 + i * 14}l20 7M${cx + 10} ${t.y0 + 26 + i * 14}l-20 7`, { lw: 2.3, stroke: '#ffe9b0' });
      window_(ctx, t.x0 + 12, t.y0 + 48, 13, 21);
      shape(ctx, '#7a4a26', `M${t.x0 + 4} ${t.y1 + 1}v-17a8 8 0 0 1 17 0v17Z`, { lw: 2.4 });
      // Fleece cuff doubles as the battlement
      shape(ctx, '#fff3d6', `M${t.x0 - 10} ${t.y0 + 1}H${t.x1 + 4}q5 6 0 12q-6 5 -11 1q-6 5 -11 0q-6 5 -11 0q-6 5 -11 0q-6 5 -11 0q-6 4 -11 -2q-5 -6 0 -11Z`, { lw: 2.7, shade: [['#e0c896', rect(t.x0 - 14, t.y0 + 9, 80, 12)]] });
    },
    upper(ctx, u) {
      shape(ctx, '#a8703c', `M${u.x0} ${u.y1 + 1}V${u.y0 + 6}l4 -7l4 7V${u.y1 + 1}Z`, { lw: 2.4 });
      shape(ctx, '#d5dbe2', oval(u.x0 + 4, u.y0 + 12, 2.6), { lw: 1.6 });
    },
    front(ctx, f) {
      for (let i = 0; i < 3; i++) shape(ctx, i === 1 ? '#c98a4c' : '#a8703c', `M${f.x0 + i * 5.7} ${f.y1}V${f.y0 + 6}l3 -7l3 7V${f.y1}Z`, { lw: 2.2 });
      shape(ctx, '#6b3a16', rect(f.x0 - 1.5, f.y1 - 13, f.x1 - f.x0 + 3, 5), { lw: 1.9 });
      shape(ctx, '#d5dbe2', `M${f.x0 + 1} ${f.y0 + 22}q-1 -11 7.5 -11t7.5 11Z`, { lw: 2 });
      shape(ctx, '#fff3d6', `M${f.x0 + 2} ${f.y0 + 17}q-6 -1 -5 -9q4 4 7 4ZM${f.x1 - 2} ${f.y0 + 17}q6 -1 5 -9q-4 4 -7 4Z`, { lw: 1.7 });
    },
  },
];

// --- Slug -------------------------------------------------------------------

const drip = (x, y, w, h) => `M${x} ${y}h${w}v${h * 0.6}a${w / 2} ${w / 2} 0 0 1 ${-w} 0Z`;

const slime = (ctx, x0, x1, y, seed = 0, color = '#8be33c') => {
  // A dripping coat along the top edge of something.
  let d = `M${x0} ${y}H${x1}`;
  const n = Math.max(2, Math.round((x1 - x0) / 13));
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const h = [6, 16, 9, 21, 7, 13][(i + seed) % 6];
    d += `v${h}a${w / 4} ${w / 4} 0 0 1 ${-w / 2} 0v${-h + 5}a${w / 4} ${w / 4} 0 0 0 ${-w / 2} 0v-5`;
  }
  shape(ctx, color, `${d}Z`, { lw: 2.3 });
  line(ctx, `M${x0 + 5} ${y + 3}H${x1 - 8}`, { lw: 2.2, stroke: '#d8ff9a' });
};

const mushroom = (ctx, x, y, h, r, cap, stem = '#f0e4ff') => {
  shape(ctx, stem, `M${x - r * 0.3} ${y}q${r * 0.12} ${-h * 0.6} 0 ${-h + r * 0.4}h${r * 0.6}q${-r * 0.1} ${h * 0.4} 0 ${h - r * 0.4}Z`, { lw: 2.2 });
  shape(ctx, cap, `M${x - r} ${y - h + r * 0.55}C${x - r} ${y - h - r * 0.75} ${x + r} ${y - h - r * 0.75} ${x + r} ${y - h + r * 0.55}Q${x} ${y - h + r * 0.9} ${x - r} ${y - h + r * 0.55}Z`, { lw: 2.4 });
  for (const [dx, dy, q] of [[-0.4, 0.05, 0.2], [0.2, -0.22, 0.17], [0.55, 0.2, 0.14]]) shape(ctx, '#e9fff4', oval(x + dx * r, y - h + dy * r, q * r), { lw: 0 });
};

export const slug = [
  {
    hull(ctx) {
      line(ctx, 'M-40 4q-8 12 4 18M10 6q8 10 -2 18M52 4q10 8 2 16', { lw: 5, stroke: '#2f6a14' });
      shape(ctx, '#58b02e', 'M-101 -20C-100 -32 -92 -35 -80 -34H86C98 -34 103 -26 100 -16C88 4 40 12 0 12S-90 4 -101 -20Z', {
        lw: 3.2,
        shade: [['#3a8118', 'M-106 -12Q0 16 106 -12V20H-106Z'], ['#8bdc55', 'M-90 -31H90Q0 -24 -90 -31Z']],
      });
      line(ctx, 'M0 -30Q-30 -10 -70 -8M0 -30Q-10 -8 -26 6M0 -30Q14 -8 26 6M0 -30Q34 -12 74 -8', { lw: 2.2, stroke: '#2f6a14' });
      // Curled-up back edge
      shape(ctx, '#6cc63a', 'M-101 -20C-112 -34 -110 -50 -98 -54C-100 -44 -92 -38 -80 -34Z', { lw: 2.8, shade: [['#3a8118', 'M-112 -40q8 12 22 8l-10 14Z']] });
      dots(ctx, '#c9f59a', [[-52, -20], [44, -22], [66, -26], [-78, -24]], 2.8);
    },
    front(ctx, f) {
      // Lotus bud
      const x = (f.x0 + f.x1) / 2;
      shape(ctx, '#ffd0e8', `M${x} ${f.y0}C${x + 10} ${f.y0 + 10} ${x + 9} ${f.y1 - 4} ${x} ${f.y1}C${x - 9} ${f.y1 - 4} ${x - 10} ${f.y0 + 10} ${x} ${f.y0}Z`, { lw: 2.4 });
      shape(ctx, '#ff86bf', `M${f.x0 - 3} ${f.y0 + 8}C${f.x0 + 8} ${f.y0 + 12} ${x + 2} ${f.y1 - 4} ${x} ${f.y1}C${f.x0 - 5} ${f.y1 - 2} ${f.x0 - 6} ${f.y0 + 18} ${f.x0 - 3} ${f.y0 + 8}Z`, { lw: 2.3 });
      shape(ctx, '#ff6bb0', `M${f.x1 + 3} ${f.y0 + 8}C${f.x1 - 8} ${f.y0 + 12} ${x - 2} ${f.y1 - 4} ${x} ${f.y1}C${f.x1 + 5} ${f.y1 - 2} ${f.x1 + 6} ${f.y0 + 18} ${f.x1 + 3} ${f.y0 + 8}Z`, { lw: 2.3 });
    },
  },
  {
    hull(ctx) {
      // A gnarled branch at the back
      const branch = 'M-88 -34C-96 -70 -90 -96 -98 -128M-93 -80C-104 -88 -106 -98 -108 -104M-94 -100C-86 -108 -84 -118 -80 -124';
      line(ctx, branch, { lw: 10 });
      line(ctx, branch, { lw: 5.2, stroke: '#7d5a38' });
      for (const [x, y] of [[-98, -132], [-109, -108], [-79, -128]]) shape(ctx, '#6cc63a', oval(x, y, 8, 5.5), { lw: 2.2 });
      const log = (x0, x1, y, r, c) => {
        shape(ctx, c, `M${x0} ${y - r}H${x1}a${r * 0.6} ${r} 0 0 1 0 ${r * 2}H${x0}a${r * 0.6} ${r} 0 0 1 0 ${-r * 2}Z`, { lw: 2.9, shade: [['#00000033', rect(x0 - 10, y + r * 0.2, x1 - x0 + 20, r)]] });
        shape(ctx, '#d9b27c', oval(x1, y, r * 0.6, r), { lw: 2.6 });
        line(ctx, oval(x1, y, r * 0.3, r * 0.5), { lw: 1.5 });
      };
      log(-88, 84, 6, 11, '#6e4c2c');
      log(-94, 90, -11, 11, '#85603a');
      log(-90, 92, -24, 10.5, '#9a7147');
      line(ctx, 'M-60 -24q10 4 22 0M10 -10q14 4 30 -1M-40 6q14 3 24 0M52 -26q8 3 16 0', { lw: 1.7 });
      slime(ctx, -92, 94, DECK, 1);
    },
    tower(ctx, t) {
      shape(ctx, '#85603a', `M${t.x0} ${t.y0}H${t.x1}C${t.x1 - 3} ${t.y0 + 26} ${t.x1} ${t.y1 - 12} ${t.x1 + 9} ${t.y1}H${t.x0 - 9}C${t.x0} ${t.y1 - 12} ${t.x0 + 3} ${t.y0 + 26} ${t.x0} ${t.y0}Z`, {
        lw: 3,
        shade: [['#5f4124', rect(t.x0 - 12, t.y0 - 2, 25, 80)], ['#a67c50', rect(t.x1 - 8, t.y0 - 2, 20, 80)]],
      });
      line(ctx, `M${t.x0 + 14} ${t.y1 - 4}q-3 -16 1 -26M${t.x1 - 11} ${t.y1 - 3}q3 -12 0 -22`, { lw: 1.7 });
      shape(ctx, '#2c1c0e', oval((t.x0 + t.x1) / 2, t.y1 - 21, 11, 13), { lw: 2.6 });
      dots(ctx, '#d8ff5a', [[-60, t.y1 - 23], [-52, t.y1 - 23]], 3, 1.6);
      dots(ctx, INK, [[-59.5, t.y1 - 22.5], [-51.5, t.y1 - 22.5]], 1.3);
      slime(ctx, t.x0 - 3, t.x1 + 3, t.y0, 3);
    },
    upper(ctx, u) {
      shape(ctx, '#85603a', `M${u.x0 - 1} ${u.y1}l1 -11l4 -5l4 4l1 12Z`, { lw: 2.3 });
      shape(ctx, '#8be33c', drip(u.x0 + 1, u.y0 + 2, 6, 12), { lw: 1.7 });
    },
    front(ctx, f) {
      shape(ctx, '#9a7147', `M${f.x0 - 1} ${f.y1}q3 -16 1 -${f.y1 - f.y0 - 3}l5 -3l5 2l6 0q-2 18 1 ${f.y1 - f.y0 + 1}Z`, { lw: 2.6, shade: [['#6e4c2c', rect(f.x0 - 3, f.y0, 7, 50)]] });
      slime(ctx, f.x0 - 2, f.x1 + 2, f.y0, 0);
      shape(ctx, '#c86bff', oval(f.x1, f.y1 - 9, 4, 3), { lw: 1.7 });
    },
  },
  {
    hull(ctx) {
      mushroom(ctx, -92, DECK, 128, 22, '#3fd8c8');
      mushroom(ctx, -104, -30, 70, 13, '#ff7ad0');
      shape(ctx, '#4a3f8a', 'M-101 -22C-98 -34 -88 -36 -76 -34H82C96 -36 104 -26 100 -14C104 0 84 4 80 14C60 20 44 10 24 17C4 22 -14 10 -34 17C-54 22 -66 12 -80 13C-86 2 -106 -4 -101 -22Z', {
        lw: 3.2,
        shade: [['#33296b', 'M-108 -4Q-50 6 0 -4T108 -6V24H-108Z'], ['#6f62bd', 'M-90 -33H92Q50 -26 0 -28T-90 -33Z']],
      });
      for (const [x, y, r, c] of [[-70, -12, 6, '#3fd8c8'], [-52, 2, 4, '#ffe14a'], [-14, -14, 5, '#ff7ad0'], [8, -2, 7, '#3fd8c8'], [40, -16, 5, '#ffe14a'], [62, -4, 6, '#ff7ad0'], [84, -18, 4, '#3fd8c8']]) {
        shape(ctx, `${c}44`, oval(x, y, r * 1.9), { lw: 0 });
        shape(ctx, c, oval(x, y, r, r * 0.8), { lw: 2, shade: [['#ffffffaa', oval(x - r * 0.3, y - r * 0.3, r * 0.3)]] });
      }
      const coral = 'M22 -34q-4 -9 -10 -12M22 -34q1 -12 6 -15M22 -40q-2 -6 -1 -12';
      line(ctx, coral, { lw: 6 });
      line(ctx, coral, { lw: 2.8, stroke: '#ff8a6b' });
    },
    tower(ctx, t) {
      // Giant glowing mushroom, stem thick enough to hide behind
      shape(ctx, '#d9ccff', `M${t.x0 + 5} ${t.y0 + 22}H${t.x1 - 5}C${t.x1 - 8} ${t.y0 + 50} ${t.x1 - 6} ${t.y1 - 14} ${t.x1 + 4} ${t.y1}H${t.x0 - 4}C${t.x0 + 6} ${t.y1 - 14} ${t.x0 + 8} ${t.y0 + 50} ${t.x0 + 5} ${t.y0 + 22}Z`, {
        lw: 3,
        shade: [['#a595e0', rect(t.x0 - 6, t.y0, 24, 100)], ['#f4eeff', rect(t.x1 - 14, t.y0, 7, 100)]],
      });
      shape(ctx, '#ffe67a', `M-64 ${t.y1}v-12a8 9 0 0 1 16 0v12Z`, { lw: 2.3 });
      dots(ctx, '#3fd8c8', [[-70, -62], [-44, -72], [-62, -78]], 3, 1.7);
      shape(ctx, '#b18cff', `M${t.x0 + 3} ${t.y0 + 22}q25 10 50 0l-4 7q-21 7 -42 0Z`, { lw: 2.2 });
      shape(ctx, '#ff5fb0', `M${t.x0 - 8} ${t.y0 + 20}C${t.x0 - 12} ${t.y0 + 6} ${t.x0 - 4} ${t.y0} ${t.x0 + 8} ${t.y0}H${t.x1 - 8}C${t.x1 + 4} ${t.y0} ${t.x1 + 11} ${t.y0 + 6} ${t.x1 + 7} ${t.y0 + 20}Q${(t.x0 + t.x1) / 2} ${t.y0 + 32} ${t.x0 - 8} ${t.y0 + 20}Z`, {
        lw: 3,
        shade: [['#c93585', rect(t.x0 - 14, t.y0 + 15, 90, 20)], ['#ff9fd2', rect(t.x0, t.y0, 60, 3.5)]],
      });
      for (const [x, y, r] of [[-72, 10, 5], [-54, 13, 6], [-37, 9, 4.5]]) shape(ctx, '#d8fff4', oval(x, t.y0 + y, r, r * 0.8), { lw: 1.8 });
    },
    upper(ctx, u) {
      shape(ctx, '#f0e4ff', `M${u.x0 + 1} ${u.y1 + 1}V${u.y0 + 7}h6V${u.y1 + 1}Z`, { lw: 2 });
      shape(ctx, '#3fd8c8', `M${u.x0 - 3} ${u.y0 + 10}C${u.x0 - 3} ${u.y0 - 4} ${u.x1 + 3} ${u.y0 - 4} ${u.x1 + 3} ${u.y0 + 10}Z`, { lw: 2.2, shade: [['#ffffffaa', oval(u.x0 + 2, u.y0 + 4, 2)]] });
    },
    front(ctx, f) {
      mushroom(ctx, f.x1 - 3, f.y1, 24, 8, '#ffe14a');
      mushroom(ctx, f.x0 + 7, f.y1, f.y1 - f.y0 - 5, 11, '#3fd8c8');
    },
  },
];
