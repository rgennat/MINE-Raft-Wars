import { INK, at, line, oval, round, shape, star, tint } from './ink.js';

// Crew are drawn standing on (0, 0) and facing +x. They are about 60 units
// tall, most of it head, and hats may poke out above that.

const SKIN = { light: '#ffd3a6', tan: '#eeb27c', brown: '#a9683d', dark: '#7a4a2b' };
const WHITE = '#fffdf6';

// --- shared body parts ------------------------------------------------------

function legs(ctx, { pants = '#3b4a68', shoe = '#4a2f20', big = false } = {}) {
  for (const x of [-7, 5]) {
    shape(ctx, pants, `M${x - 4} -14h9v10h-9Z`, { lw: 2 });
    if (big) {
      shape(ctx, shoe, `M${x - 6} -13h11v5c4 0 8 2 8 8h-19Z`, { lw: 2.2, shade: [['#00000033', `M${x - 6} -3h20v4h-20Z`]] });
    } else shape(ctx, shoe, `M${x - 5} -5h8c4 0 6 2 6 5h-14Z`, { lw: 2 });
  }
}

function torso(ctx, color, { dark = tint(color, -0.18), wide = 0 } = {}) {
  const w = 11 + wide;
  shape(ctx, color, `M${-w} -26q${w} -7 ${w * 2} 0l2 17q-${w + 2} 5 -${w * 2 + 4} 0Z`, {
    lw: 2.3,
    shade: [[dark, `M${-w - 4} -28h9q-3 10 -1 22h-10Z`]],
  });
}

function robe(ctx, color, trim) {
  shape(ctx, color, 'M-11 -27q11 -6 22 0q3 14 7 27h-36q4 -13 7 -27Z', {
    lw: 2.3,
    shade: [
      [tint(color, -0.2), 'M-13 -30h9q-2 16 -7 31h-10Z'],
      [trim, 'M-20 -5h40v6h-40Z'],
    ],
  });
  shape(ctx, '#4a2f20', 'M3 -1h10q3 0 3 3h-14Z', { lw: 1.8 });
}

/** Both arms. When aiming, the launcher draws its own hands, so skip them. */
function arms(ctx, look, color, skin) {
  if (look.mood === 'aim') return;
  const up = look.mood === 'cheer';
  const flail = look.mood === 'fly';
  const pose = up
    ? [['M-9 -23q-10 -6 -11 -18', -20, -43], ['M10 -23q10 -6 11 -18', 21, -43]]
    : flail
      ? [['M-9 -22q-9 -2 -15 -11', -25, -35], ['M10 -22q9 0 15 -9', 26, -33]]
      : [['M-9 -22q-7 5 -6 11', -15, -10], ['M10 -22q7 5 5 11', 15, -10]];
  for (const [d, hx, hy] of pose) {
    line(ctx, d, { lw: 8.4 });
    line(ctx, d, { lw: 4.4, stroke: color });
    shape(ctx, skin, oval(hx, hy, 3.7), { lw: 1.9 });
  }
}

function head(ctx, skin, { rx = 17, ry = 15.5, x = 1, y = -42 } = {}) {
  shape(ctx, skin, oval(x, y, rx, ry), { lw: 2.5, shade: [[tint(skin, -0.12), `M${x - rx - 2} ${y - ry - 2}h${rx * 0.62}q-3 ${ry} 6 ${ry * 2 + 4}h${-rx}Z`]] });
}

const ear = (ctx, skin, x = -7, y = -40) => {
  shape(ctx, skin, oval(x, y, 3.6, 4.4), { lw: 2 });
  line(ctx, `M${x + 1} ${y - 2}q-3 2 0 4`, { lw: 1.3 });
};

function eyes(ctx, look, { x = 5, y = -43, gap = 8.5, r = 4.1, tall = 5, brow = INK, browW = 2.4, lazy = false, lash = false, pupil = '#1b1210' } = {}) {
  const spots = [x, x + gap];
  const { mood } = look;
  if (mood === 'hurt') {
    for (const ex of spots) line(ctx, `M${ex - 3} ${y - 3}l6 6M${ex + 3} ${y - 3}l-6 6`, { lw: 2.4 });
    return;
  }
  if (look.blink || mood === 'cheer') {
    for (const ex of spots) line(ctx, mood === 'cheer' ? `M${ex - 3.4} ${y + 1.5}q3.4 -6 6.8 0` : `M${ex - 3.4} ${y}h6.8`, { lw: 2.4 });
  } else {
    const wide = mood === 'fly' ? 1.18 : 1;
    for (const ex of spots) {
      shape(ctx, WHITE, oval(ex, y, r * wide, tall * wide), { lw: 1.9 });
      ctx.fillStyle = pupil;
      ctx.beginPath();
      ctx.arc(ex + (mood === 'fly' ? 0 : 1.3), y + 0.6, mood === 'fly' ? 1.5 : 2.1, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex + 1.9, y - 0.4, 0.75, 0, 7);
      ctx.fill();
      if (lazy) shape(ctx, lazy, `M${ex - r - 0.4} ${y}a${r + 0.4} ${tall + 0.4} 0 0 1 ${2 * r + 0.8} 0Z`, { lw: 1.7 });
      if (lash) line(ctx, `M${ex + 3} ${y - 4}l3 -2.4M${ex + 1} ${y - 5}l1.6 -3`, { lw: 1.6 });
    }
  }
  if (brow) {
    const angry = mood === 'aim' ? 2.2 : mood === 'fly' ? -2.6 : 0;
    const by = y - tall - 3;
    line(ctx, `M${spots[0] - 4} ${by - angry * 0.5}L${spots[0] + 3.4} ${by + angry * 0.6}M${spots[1] - 2.6} ${by + angry * 0.6}L${spots[1] + 4} ${by - angry * 0.5}`, { lw: browW, stroke: brow });
  }
}

function mouth(ctx, look, x = 9, y = -33, w = 4) {
  const { mood } = look;
  if (mood === 'cheer') shape(ctx, '#7c1f1f', `M${x - w} ${y - 1.5}h${w * 2}q-1 6.5 ${-w} 6.5t${-w} -6.5Z`, { lw: 1.8 });
  else if (mood === 'fly' || mood === 'hurt') shape(ctx, '#7c1f1f', oval(x, y + 0.8, 2.8, 3.4), { lw: 1.8 });
  else if (mood === 'aim') line(ctx, `M${x - w + 1} ${y + 1}h${w + 2}`, { lw: 2 });
  else line(ctx, `M${x - w} ${y - 0.5}q${w} 4 ${w * 2} -1`, { lw: 2 });
}

const nose = (ctx, skin, x = 12, y = -37.5, r = 2.7) => shape(ctx, tint(skin, -0.08), oval(x, y, r * 1.15, r), { lw: 1.7 });

// --- Wizard -----------------------------------------------------------------

function wizardHat(ctx, color, { band = '#ffd54a', stars = true, bend = 0, moon = false, y = -52 } = {}) {
  shape(ctx, color, `M-15 ${y - 1}C-10 ${y - 16} -8 ${y - 26} ${-10 - bend} ${y - 38}C${2 - bend * 0.4} ${y - 30} 12 ${y - 18} 17 ${y - 1}Z`, {
    lw: 2.4,
    shade: [[tint(color, -0.22), `M-18 ${y + 2}C-12 ${y - 16} -9 ${y - 26} ${-12 - bend} ${y - 40}l6 4C-4 ${y - 22} -6 ${y - 12} -7 ${y + 2}Z`]],
  });
  shape(ctx, band, `M-15.5 ${y - 5}q16 5 32 0l1.5 5q-17 6 -35 0Z`, { lw: 2 });
  shape(ctx, color, `M-25 ${y + 1}Q1 ${y - 7} 27 ${y + 1}Q14 ${y + 7.5} 1 ${y + 7.5}T-25 ${y + 1}Z`, { lw: 2.4 });
  if (stars) {
    shape(ctx, band, star(3, y - 13, 4.6), { lw: 1.3 });
    shape(ctx, band, star(-5, y - 23, 3), { lw: 1.1 });
  }
  if (moon) shape(ctx, '#fff3b0', `M4 ${y - 20}a6.5 6.5 0 1 0 5 11a5.4 5.4 0 1 1 -5 -11Z`, { lw: 1.4 });
}

const wizard = [
  (ctx, look) => {
    if (look.mood !== 'aim') {
      line(ctx, 'M-18 2L-20 -52', { lw: 5.4 });
      line(ctx, 'M-18 2L-20 -52', { lw: 2.4, stroke: '#a86f3c' });
      shape(ctx, '#6fe3ff', oval(-20, -56, 5.4), { lw: 2, shade: [['#ffffffaa', oval(-22, -58, 2.4)]] });
    }
    robe(ctx, '#7c4dff', '#ffd54a');
    arms(ctx, look, '#7c4dff', SKIN.light);
    head(ctx, SKIN.light);
    shape(ctx, '#f4f6ff', 'M-15 -44C-16 -30 -10 -18 3 -11C8 -8 9 -14 13 -20C18 -27 19 -33 17 -38C12 -34 7 -36 4 -34C-2 -31 -6 -38 -8 -46Z', {
      lw: 2.3,
      shade: [['#cfd6f2', 'M-17 -46C-17 -28 -8 -16 4 -8C-3 -18 -7 -28 -7 -46Z']],
    });
    eyes(ctx, look, { brow: '#e9edff', browW: 3.4 });
    nose(ctx, SKIN.light, 13, -37, 3.2);
    shape(ctx, '#f4f6ff', 'M4 -33q5 -4 9 -1q4 -3 7 1q-4 4 -7 2q-4 3 -9 -2Z', { lw: 1.8 });
    wizardHat(ctx, '#7c4dff');
  },
  (ctx, look) => {
    shape(ctx, '#2b1a3d', 'M-14 -46C-22 -34 -20 -18 -16 -10C-8 -12 -6 -24 -6 -40Z', { lw: 2.3 });
    robe(ctx, '#2850b8', '#9fd6ff');
    shape(ctx, '#fff3b0', star(-1, -15, 4.4), { lw: 1.4 });
    arms(ctx, look, '#2850b8', SKIN.brown);
    head(ctx, SKIN.brown);
    shape(ctx, '#2b1a3d', 'M-16 -40C-18 -54 -4 -60 8 -57C2 -52 -6 -48 -9 -34Z', { lw: 2.2 });
    eyes(ctx, look, { brow: '#2b1a3d', lash: true });
    line(ctx, `${oval(5.4, -43, 5.8)}${oval(14.4, -43, 5.4)}`, { lw: 1.7, stroke: '#ffd54a' });
    nose(ctx, SKIN.brown, 11.5, -36.5, 2.2);
    mouth(ctx, look, 9.5, -32);
    wizardHat(ctx, '#2850b8', { band: '#9fd6ff', stars: false, moon: true });
  },
  (ctx, look) => {
    robe(ctx, '#16a39a', '#ffd54a');
    arms(ctx, look, '#16a39a', SKIN.light);
    head(ctx, SKIN.light, { ry: 14.5 });
    shape(ctx, '#ef7a2d', 'M-16 -42C-20 -36 -16 -32 -12 -31C-12 -36 -10 -40 -6 -44Z', { lw: 2 });
    ear(ctx, SKIN.light, -6, -38);
    eyes(ctx, look, { r: 4.6, tall: 5.4, y: -42, brow: '#c25a18' });
    nose(ctx, SKIN.light, 12, -36, 2);
    ctx.fillStyle = '#d07b45';
    for (const [x, y] of [[0, -35], [3, -33.5], [15.5, -35], [1, -32]]) ctx.fillRect(x, y, 1.4, 1.4);
    mouth(ctx, look, 9, -32);
    shape(ctx, '#ef7a2d', 'M-4 -48q3 7 8 3q3 5 8 0q3 3 5 -1l-4 -6h-16Z', { lw: 1.8 });
    wizardHat(ctx, '#16a39a', { bend: 12, y: -51 });
  },
];

// --- Boot -------------------------------------------------------------------

function helmet(ctx, { metal = '#c3ccd6', y = -48.5, horns = true, wings = false } = {}) {
  if (horns) {
    for (const s of [-1, 1]) {
      shape(ctx, '#fff3d6', `M${1 + s * 13} ${y - 5}C${1 + s * 24} ${y - 4} ${1 + s * 27} ${y - 14} ${1 + s * 24} ${y - 24}C${1 + s * 20} ${y - 15} ${1 + s * 17} ${y - 13} ${1 + s * 11} ${y - 13}Z`, {
        lw: 2.3,
        shade: [['#d8b98a', `M${1 + s * 10} ${y - 16}h${s * 9}v14h${-s * 9}Z`]],
      });
    }
  }
  shape(ctx, metal, `M-17 ${y + 1}C-18 ${y - 22} 20 ${y - 22} 19 ${y + 1}Z`, {
    lw: 2.4,
    shade: [[tint(metal, -0.2), `M-19 ${y + 2}C-19 ${y - 14} -10 ${y - 18} -5 ${y - 18}C-9 ${y - 10} -9 ${y - 4} -9 ${y + 2}Z`], ['#ffffff88', oval(8, y - 10, 5, 3)]],
  });
  shape(ctx, '#d99a2b', `M-19 ${y - 2}q20 5 39 0v5.5q-19 5 -39 0Z`, { lw: 2.1 });
  shape(ctx, '#d99a2b', `M-1 ${y - 17}h5l1 16h-7Z`, { lw: 1.8 });
  ctx.fillStyle = '#fff2b8';
  for (const x of [-13, -6, 8, 14]) {
    ctx.beginPath();
    ctx.arc(x, y + 1.3, 1.2, 0, 7);
    ctx.fill();
  }
  if (wings) {
    shape(ctx, '#ffffff', `M-9 ${y - 3}C-24 ${y - 6} -26 ${y - 20} -23 ${y - 28}C-18 ${y - 24} -14 ${y - 22} -12 ${y - 23}C-9 ${y - 18} -5 ${y - 14} -4 ${y - 7}Z`, { lw: 2.2 });
    line(ctx, `M-21 ${y - 20}q4 7 11 10M-18 ${y - 12}q3 4 9 5`, { lw: 1.5 });
  }
}

const boot = [
  (ctx, look) => {
    legs(ctx, { pants: '#5a4632', shoe: '#c23b22', big: true });
    torso(ctx, '#8a5a35', { wide: 2 });
    shape(ctx, '#e9d8b8', 'M-15 -28q16 -8 32 0l-2 6q-4 -2 -6 2q-4 -4 -7 0q-4 -4 -8 0q-3 -4 -7 -2Z', { lw: 2 });
    shape(ctx, '#ffcf4a', round(-3, -15, 8, 6, 1.5), { lw: 1.8 });
    arms(ctx, look, '#8a5a35', SKIN.light);
    head(ctx, SKIN.light);
    eyes(ctx, look, { brow: '#b23c12', browW: 3.6, y: -41 });
    shape(ctx, '#e2571e', 'M-16 -44C-18 -28 -8 -14 5 -13C15 -14 21 -26 18 -36C14 -32 9 -36 5 -33C-2 -30 -8 -34 -9 -45Z', {
      lw: 2.3,
      shade: [['#b8400f', 'M-18 -46C-19 -26 -8 -12 6 -10C-3 -18 -9 -28 -8 -46Z']],
    });
    line(ctx, 'M1 -20q1 4 4 5M9 -21q0 4 2 5', { lw: 1.5 });
    nose(ctx, SKIN.light, 13, -36, 3.4);
    helmet(ctx, {});
  },
  (ctx, look) => {
    if (look.mood !== 'fly') {
      shape(ctx, '#c23b22', oval(-14, -20, 12.5), { lw: 2.4, shade: [['#fff3d6', 'M-14 -34v14h14v14h-14v-14h-14v-14Z']] });
      shape(ctx, '#c3ccd6', oval(-14, -20, 3.6), { lw: 1.9 });
    }
    legs(ctx, { pants: '#6b7f94', shoe: '#7a4a26', big: true });
    torso(ctx, '#6b7f94');
    shape(ctx, '#d99a2b', 'M-13 -14q13 4 26 0v4q-13 4 -26 0Z', { lw: 1.8 });
    arms(ctx, look, '#6b7f94', SKIN.light);
    head(ctx, SKIN.light);
    shape(ctx, '#ffd65c', 'M-14 -48C-20 -36 -14 -28 -12 -16C-11 -11 -5 -11 -5 -17C-5 -26 -9 -32 -5 -46Z', { lw: 2.2 });
    line(ctx, 'M-15 -31q5 3 8 0M-13 -24q4 3 7 0', { lw: 1.5 });
    shape(ctx, '#c23b22', 'M-12 -17h8v4h-8Z', { lw: 1.6 });
    eyes(ctx, look, { brow: '#c98f1f', lash: true, y: -41 });
    nose(ctx, SKIN.light, 13, -36, 2.1);
    mouth(ctx, look, 9.5, -31.5);
    helmet(ctx, { metal: '#e3e8ee', horns: false, wings: true });
  },
  (ctx, look) => {
    legs(ctx, { pants: '#42603a', shoe: '#7a4a26', big: true });
    torso(ctx, '#4f8a4a');
    line(ctx, 'M-10 -26L12 -10', { lw: 5 });
    line(ctx, 'M-10 -26L12 -10', { lw: 2.4, stroke: '#a8703c' });
    arms(ctx, look, '#4f8a4a', SKIN.tan);
    head(ctx, SKIN.tan);
    ear(ctx, SKIN.tan);
    eyes(ctx, look, { brow: '#5a3416', browW: 3, y: -42 });
    shape(ctx, '#7a4a22', 'M-6 -34C-4 -22 4 -19 10 -20C17 -22 19 -30 18 -35C13 -31 9 -34 5 -32C1 -30 -3 -32 -6 -34Z', { lw: 2.1 });
    nose(ctx, SKIN.tan, 13, -36.5, 3);
    // A boot for a hat: toe forward, sole up.
    shape(ctx, '#c23b22', 'M-17 -48C-19 -58 -14 -62 -14 -76H4C5 -68 8 -65 16 -64C24 -62 26 -55 22 -48Z', {
      lw: 2.4,
      shade: [['#93260f', 'M-20 -46v-32h8q-1 16 0 32Z'], ['#d5dbe2', 'M14 -68q13 2 10 22h-9q3 -12 -1 -22Z']],
    });
    shape(ctx, '#4a2413', 'M-19 -50q21 5 42 0v5q-21 5 -42 0Z', { lw: 2.1 });
    shape(ctx, '#e9d8b8', round(-17, -80, 23, 6, 3), { lw: 2 });
    line(ctx, 'M-2 -70l7 2M-2 -64l8 2M0 -58l9 1', { lw: 1.9, stroke: '#ffe9b0' });
  },
];

// --- Slug -------------------------------------------------------------------

function slugBody(ctx, look, skin, belly, { lash = false } = {}) {
  const dark = tint(skin, -0.22);
  shape(ctx, skin, 'M-27 0C-29 -7 -21 -8 -16 -13C-12 -20 -15 -28 -14 -38C-12 -51 17 -52 18 -37C19 -27 15 -20 15 -12C16 -7 22 -6 21 0Z', {
    lw: 2.5,
    shade: [
      [belly, 'M5 -28C12 -30 22 -26 22 -12V2H-2C3 -8 2 -20 5 -28Z'],
      [dark, 'M-32 2V-14L-15 -44L-8 -46C-14 -30 -6 -16 -16 2Z'],
    ],
  });
  line(ctx, 'M6 -21q5 2 9 0M5 -14q5 2 10 0M4 -7q6 2 12 0', { lw: 1.4, stroke: tint(belly, -0.35) });
  for (const [x, y, r] of [[-7, -20, 2.8], [-11, -11, 2.2], [-5, -30, 2.2]]) shape(ctx, tint(skin, 0.35), oval(x, y, r), { lw: 0 });
  const lean = look.mood === 'fly' ? -5 : look.mood === 'hurt' ? -8 : 0;
  for (const x of [2, 13]) {
    line(ctx, `M${x} -44Q${x + lean * 0.4} -52 ${x + lean + 1} -57`, { lw: 7.6 });
    line(ctx, `M${x} -44Q${x + lean * 0.4} -52 ${x + lean + 1} -57`, { lw: 3.6, stroke: skin });
  }
  eyes(ctx, look, { x: 2 + lean, y: -59, gap: 12.5, r: 5.6, tall: 6, brow: null, lash });
  if (look.mood === 'aim') line(ctx, `M${-3} -66.5l10 3M${11} -63.5l10 -3`, { lw: 2.6 });
  mouth(ctx, look, 10, -36, 5);
  if (look.mood !== 'aim') {
    const y = look.mood === 'cheer' || look.mood === 'fly' ? -34 : -18;
    line(ctx, `M-3 -24Q-4 ${y - 2} 1 ${y}`, { lw: 6.5 });
    line(ctx, `M-3 -24Q-4 ${y - 2} 1 ${y}`, { lw: 2.9, stroke: skin });
  }
}

const slug = [
  (ctx, look) => {
    slugBody(ctx, look, '#6cc63a', '#eef59a');
    shape(ctx, '#ff8b3d', 'M-15 -29q15 6 32 -1l-1 6q-14 6 -30 1Z', { lw: 2 });
    shape(ctx, '#ff8b3d', 'M-13 -26l-9 4l3 4l-5 5l12 -6Z', { lw: 1.9 });
  },
  (ctx, look) => {
    slugBody(ctx, look, '#c86bff', '#ffe0f4', { lash: true });
    shape(ctx, '#ff5a9d', oval(4.5, -36, 2.6, 1.7), { lw: 0 });
    shape(ctx, '#ffdf57', 'M-9 -46l-11 -7l1 12Zl9 -10l5 9Z', { lw: 2 });
    shape(ctx, '#ffdf57', oval(-8, -46, 3), { lw: 1.8 });
  },
  (ctx, look) => {
    slugBody(ctx, look, '#2fb8a6', '#d5f7da');
    shape(ctx, '#d98a4a', oval(-13, -21, 14, 13), { lw: 2.5, shade: [['#b0662c', 'M-30 -36h10q-6 16 6 30h-16Z']] });
    line(ctx, 'M-13 -20q3 -3 5 1q0 6 -7 5q-7 -2 -5 -9q4 -8 13 -4', { lw: 2.2 });
    shape(ctx, '#57a82c', 'M-13 -44C-8 -54 8 -56 22 -47C12 -44 -2 -40 -13 -44Z', { lw: 2.1 });
    line(ctx, 'M-11 -44q14 -6 27 -4', { lw: 1.3, stroke: '#2f6a14' });
  },
];

// --- Tugboat ----------------------------------------------------------------

function monkeyHead(ctx, look, fur, face) {
  for (const x of [-15, 0]) if (x < 0) shape(ctx, fur, oval(x, -42, 7), { lw: 2.3, shade: [[face, oval(x, -42, 4)]] });
  head(ctx, fur);
  shape(ctx, face, 'M-1 -50C3 -54 8 -52 9.5 -50C12 -53 18 -52 18 -44C19 -39 20 -28 9 -27C-2 -27 -3 -34 -1 -38C-4 -42 -4 -47 -1 -50Z', { lw: 1.8 });
  eyes(ctx, look, { x: 4.5, y: -43, brow: tint(fur, -0.4) });
  ctx.fillStyle = INK;
  ctx.fillRect(9, -37, 1.6, 1.8);
  ctx.fillRect(12.4, -37, 1.6, 1.8);
  mouth(ctx, look, 10, -32, 5);
}

const monkeyTail = (ctx, fur) => {
  const d = 'M-9 -9C-22 -4 -28 -14 -22 -21C-18 -25 -13 -21 -16 -17';
  line(ctx, d, { lw: 7 });
  line(ctx, d, { lw: 3, stroke: fur });
};

const tugboat = [
  (ctx, look) => {
    legs(ctx, { pants: '#f1f4f8', shoe: '#20242e' });
    torso(ctx, '#1d3f7a', { wide: 1 });
    ctx.fillStyle = '#ffd54a';
    for (const [x, y] of [[3, -22], [10, -22], [3, -16], [10, -16]]) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, 7);
      ctx.fill();
    }
    arms(ctx, look, '#1d3f7a', SKIN.tan);
    head(ctx, SKIN.tan);
    eyes(ctx, look, { brow: '#ffffff', browW: 3.4, y: -42 });
    shape(ctx, '#ffffff', 'M-15 -44C-17 -28 -6 -21 5 -21C15 -22 19 -30 18 -36C13 -31 9 -35 5 -32C-1 -30 -7 -34 -8 -45Z', { lw: 2.2, shade: [['#cfd8e2', 'M-17 -46C-18 -26 -6 -18 6 -19C-4 -26 -8 -34 -7 -46Z']] });
    nose(ctx, SKIN.tan, 13, -36, 3.3);
    shape(ctx, '#7a4320', 'M15 -30l7 1v-5h7v6q0 5 -5 5l-9 -3Z', { lw: 1.8 });
    shape(ctx, '#ffffff', 'M-18 -51C-24 -63 -10 -68 2 -67C16 -68 26 -62 20 -51Z', { lw: 2.4, shade: [['#cfd8e2', 'M-26 -48v-20h12q-5 9 -2 20Z']] });
    shape(ctx, '#1d3f7a', 'M-17 -54q18 5 36 0v5q-18 4 -36 0Z', { lw: 2 });
    shape(ctx, '#12213d', 'M6 -49q14 -1 20 4q-10 2 -21 -0.5Z', { lw: 2 });
    shape(ctx, '#ffd54a', star(9, -58, 5), { lw: 1.4 });
  },
  (ctx, look) => {
    monkeyTail(ctx, '#8b5630');
    legs(ctx, { pants: '#2c5f9e', shoe: '#8b5630' });
    torso(ctx, '#ffffff', { dark: '#d6dde6' });
    line(ctx, 'M-10 -23q11 4 21 0M-11 -18q12 4 23 0M-12 -13q12 4 25 0', { lw: 2.6, stroke: '#e2412e' });
    arms(ctx, look, '#8b5630', '#f0c08d');
    monkeyHead(ctx, look, '#8b5630', '#f0c08d');
    shape(ctx, '#e2412e', 'M-16 -47C-14 -62 16 -62 18 -48Q2 -54 -16 -47Z', { lw: 2.3 });
    shape(ctx, '#e2412e', 'M-15 -48l-11 -3l3 6l-5 5l13 -4Z', { lw: 2 });
    ctx.fillStyle = '#fff';
    for (const [x, y] of [[-6, -53], [2, -56], [10, -53]]) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, 7);
      ctx.fill();
    }
  },
  (ctx, look) => {
    monkeyTail(ctx, '#c98544');
    legs(ctx, { pants: '#ffffff', shoe: '#c98544' });
    torso(ctx, '#2f8be0');
    shape(ctx, '#ffffff', 'M-10 -27h21l-9 10Z', { lw: 1.8 });
    shape(ctx, '#e2412e', 'M-1 -21l7 0l-2 8h-3Z', { lw: 1.6 });
    arms(ctx, look, '#2f8be0', '#ffe0b0');
    if (look.mood !== 'aim' && look.mood !== 'fly') at(ctx, 17, look.mood === 'cheer' ? -48 : -13, (c) => shape(c, '#ffe14a', 'M-3 3C3 1 6 -5 5 -12l3 -1C12 -4 8 6 -1 8Z', { lw: 1.8 }));
    monkeyHead(ctx, look, '#c98544', '#ffe0b0');
    shape(ctx, '#ffffff', 'M-14 -53C-14 -66 14 -67 15 -54Z', { lw: 2.3, shade: [['#d6dde6', 'M-16 -50v-16h9v16Z']] });
    shape(ctx, '#ffffff', 'M-17 -56q17 5 35 -1l-1 7q-16 5 -33 1Z', { lw: 2.2 });
    line(ctx, 'M-15 -52q16 4 31 0', { lw: 1.8, stroke: '#2f8be0' });
  },
];

// --- Nuggets ----------------------------------------------------------------

function nuggetBody(ctx, look, color, scale = 1) {
  const dark = tint(color, -0.2);
  legs(ctx, { pants: dark, shoe: '#ffffff' });
  at(
    ctx,
    0,
    -8,
    (c) => {
      shape(c, color, 'M-17 0C-24 -6 -20 -16 -22 -24C-25 -38 -14 -49 -3 -47C6 -52 20 -48 21 -36C26 -28 20 -19 21 -11C20 0 9 3 1 1C-5 4 -12 3 -17 0Z', {
        lw: 2.5,
        shade: [
          [dark, 'M-28 6V-54H-10C-19 -40 -9 -30 -15 -20C-18 -10 -8 -4 -6 6Z'],
          [tint(color, 0.35), oval(9, -41, 7, 3.4)],
        ],
      });
      c.fillStyle = tint(color, -0.32);
      for (const [x, y] of [[-12, -10], [-3, -5], [13, -6], [-14, -30], [-6, -41], [17, -20], [4, -10], [-10, -20]]) {
        c.beginPath();
        c.ellipse(x, y, 1.7, 1.1, 0.5, 0, 7);
        c.fill();
      }
    },
    { sx: scale },
  );
}

const nuggets = [
  (ctx, look) => {
    nuggetBody(ctx, look, '#f0a63a');
    arms(ctx, look, '#d98a22', '#f0a63a');
    eyes(ctx, look, { x: 3, y: -39, gap: 10, r: 4.6, tall: 5.4, brow: '#7a4310', browW: 3 });
    mouth(ctx, look, 9, -28, 5.5);
    line(ctx, 'M-14 -22Q2 -9 18 -21', { lw: 5.4 });
    line(ctx, 'M-14 -22Q2 -9 18 -21', { lw: 2.8, stroke: '#ffe14a' });
    shape(ctx, '#6fe3ff', 'M-1 -16h8l3 4l-7 8l-7 -8Z', { lw: 1.8, shade: [['#ffffffaa', 'M-1 -16h4l-1 4h-6Z']] });
    shape(ctx, '#ffd22e', 'M-15 -51l-4 -18l10 7l8 -12l8 12l10 -8l-3 19q-14 5 -29 0Z', { lw: 2.4, shade: [['#dc9a10', 'M-22 -46v-26h7l2 26Z']] });
    shape(ctx, '#ff4d6d', oval(0, -56, 2.6), { lw: 1.5 });
    shape(ctx, '#6fe3ff', oval(9, -56, 2.2), { lw: 1.4 });
  },
  (ctx, look) => {
    // A chicken in a cook's hat. Nobody mentions it.
    shape(ctx, '#ffffff', 'M-14 -20C-28 -22 -28 -34 -24 -38C-20 -34 -16 -32 -10 -30Z', { lw: 2.2 });
    line(ctx, 'M-5 -10V0M-9 1l4 -3l5 3M6 -10V0M2 1l4 -3l6 3', { lw: 3.6 });
    line(ctx, 'M-5 -10V0M-9 1l4 -3l5 3M6 -10V0M2 1l4 -3l6 3', { lw: 1.7, stroke: '#ff9d2b' });
    shape(ctx, '#ffffff', 'M-15 -28C-16 -8 -6 -5 2 -5C12 -5 17 -12 15 -28Z', { lw: 2.4 });
    shape(ctx, '#e2412e', 'M-4 -26h19q1 10 -4 18h-13q-4 -8 -2 -18Z', { lw: 2 });
    shape(ctx, '#ffd54a', oval(6, -17, 3), { lw: 1.4 });
    if (look.mood !== 'aim') {
      const lift = look.mood === 'cheer' || look.mood === 'fly' ? -14 : 0;
      shape(ctx, '#eef1f5', `M-12 -25C-18 ${-16 + lift} -14 ${-8 + lift} -8 ${-9 + lift}C-3 -14 -3 -20 -5 -25Z`, { lw: 2.1 });
    }
    head(ctx, '#ffffff', { rx: 15.5, ry: 15 });
    shape(ctx, '#e2412e', 'M8 -31q-1 9 4 9t4 -9Z', { lw: 1.9 });
    eyes(ctx, look, { x: 4, y: -44, gap: 8, brow: '#5a3416' });
    shape(ctx, '#ffab2e', 'M8 -39q9 -4 17 2q-6 6 -16 5Z', { lw: 2 });
    if (look.mood === 'aim' || look.mood === 'idle') line(ctx, 'M11 -36.5h12', { lw: 1.4 });
    shape(ctx, '#ffffff', 'M-12 -54C-24 -58 -18 -74 -8 -70C-4 -80 10 -80 12 -70C22 -74 27 -60 16 -54Z', { lw: 2.3, shade: [['#d6dde6', 'M-24 -52v-24h12q-8 10 -2 24Z']] });
    shape(ctx, '#ffffff', 'M-13 -56q14 4 28 0v7q-14 4 -28 0Z', { lw: 2.1 });
  },
  (ctx, look) => {
    nuggetBody(ctx, look, '#d9862c', 0.92);
    arms(ctx, look, '#b86a1c', '#d9862c');
    mouth(ctx, look, 9, -27, 4.5);
    eyes(ctx, look, { x: 3, y: -37, gap: 9.5, r: 4.4, brow: null });
    if (look.mood === 'idle' || look.mood === 'aim') {
      shape(ctx, '#20242e', 'M-4 -42h11q1 9 -5 9t-6 -9ZM9 -42h10q0 9 -5 9t-5 -9Z', { lw: 1.8 });
      line(ctx, 'M-14 -40l10 -2M6 -41h4M0 -40l3 4M12 -40l2 3', { lw: 1.8 });
      line(ctx, 'M0 -40l3 4M12 -40l2 3', { lw: 1.4, stroke: '#9fd6ff' });
    }
    // Dipping-sauce tub for a helmet.
    shape(ctx, '#ffffff', 'M-17 -48l4 -17h26l5 17Z', { lw: 2.3, shade: [['#d6dde6', 'M-20 -46l4 -20h7l-1 20Z']] });
    shape(ctx, '#e8501f', 'M-19 -46q19 -7 39 0q0 5 -5 4q-3 6 -6 0q-4 6 -8 0q-3 9 -7 1q-4 4 -7 -1q-5 1 -6 -4Z', { lw: 2.1 });
    shape(ctx, '#e8501f', oval(1, -57, 4), { lw: 1.6 });
  },
];

// --- Lama -------------------------------------------------------------------

function llama(ctx, look, wool, face, poncho) {
  legs(ctx, { pants: wool, shoe: '#4a3428' });
  shape(ctx, wool, 'M-13 -12q-9 -2 -8 -9q6 -2 10 3Z', { lw: 2.1 });
  shape(ctx, poncho[0], 'M-9 -30L12 -30L19 -8L12 -10L7 -5L1 -9L-5 -5L-11 -9L-18 -7Z', {
    lw: 2.3,
    shade: [
      [poncho[1], 'M-20 -20h42v4h-42Z'],
      [poncho[2], 'M-20 -14.5h42v3h-42Z'],
      ['#00000022', 'M-20 -32h12q-4 14 -5 28h-10Z'],
    ],
  });
  if (look.mood !== 'aim') {
    const lift = look.mood === 'cheer' || look.mood === 'fly' ? -16 : 0;
    shape(ctx, wool, oval(16, -14 + lift, 4), { lw: 1.9 });
    shape(ctx, wool, oval(-15, -13 + lift, 4), { lw: 1.9 });
  }
  for (const [x, tilt] of [[-7, -0.3], [3, 0.1]]) {
    at(ctx, x, -56, (c) => shape(c, wool, 'M-4 2C-6 -8 -3 -14 1 -15C5 -10 5 -3 4 2Z', { lw: 2.2, shade: [['#f7a8b8', 'M-1.5 2C-2 -6 0 -9 1.5 -11C3 -7 3 -2 2 2Z']] }), { rotate: tilt });
  }
  shape(ctx, wool, 'M-13 -30C-19 -36 -18 -42 -15 -45C-18 -52 -9 -60 -3 -57C2 -62 11 -58 11 -53C17 -50 15 -44 13 -42L11 -28C2 -25 -8 -26 -13 -30Z', {
    lw: 2.4,
    shade: [[tint(wool, -0.14), 'M-22 -24V-62h10q-6 18 4 38Z']],
  });
  shape(ctx, face, 'M1 -44C2 -48 13 -49 15 -45C22 -45 27 -40 25 -34C23 -29 12 -28 6 -30C1 -32 0 -38 1 -44Z', { lw: 2.1 });
  eyes(ctx, look, { x: 3.5, y: -46, gap: 8, r: 3.8, tall: 4.6, brow: '#5b4636' });
  ctx.fillStyle = INK;
  ctx.fillRect(20, -40.5, 1.6, 2);
  ctx.fillRect(23, -39.5, 1.4, 2);
  mouth(ctx, look, 18, -33.5, 4);
}

const lama = [
  (ctx, look) => {
    llama(ctx, look, '#fffaf0', '#ffe6cf', ['#e0457b', '#ffd54a', '#2bb5a8']);
    line(ctx, 'M-13 -54Q0 -48 12 -54', { lw: 5.6 });
    line(ctx, 'M-13 -54Q0 -48 12 -54', { lw: 3, stroke: '#e0457b' });
    for (const [x, c] of [[-13, '#2bb5a8'], [-14, '#ffd54a']]) shape(ctx, c, oval(x, x === -13 ? -49 : -43, 3), { lw: 1.6 });
  },
  (ctx, look) => {
    for (const x of [-15, -9]) {
      line(ctx, `M${x} -40Q${x - 3} -24 ${x} -13`, { lw: 6.4 });
      line(ctx, `M${x} -40Q${x - 3} -24 ${x} -13`, { lw: 3, stroke: '#2a1a16' });
      shape(ctx, '#ff4f7b', oval(x, -12, 2.4), { lw: 1.4 });
    }
    shape(ctx, '#2a2f6b', 'M-13 -14h27l5 12q-18 5 -37 0Z', { lw: 2.3, shade: [['#ffd54a', 'M-20 -7h42v2.6h-42Z']] });
    line(ctx, 'M-5 0v1M8 0v1', { lw: 5 });
    torso(ctx, '#2bb5a8');
    shape(ctx, '#e0457b', 'M-13 -27q14 -7 27 0l-13 16Z', { lw: 2.1, shade: [['#ffd54a', 'M-14 -24l28 0l0 3h-28Z']] });
    arms(ctx, look, '#2bb5a8', SKIN.brown);
    head(ctx, '#c98352', { ry: 14.5 });
    shape(ctx, '#2a1a16', 'M-16 -40C-18 -54 -4 -56 6 -54C0 -50 -7 -46 -9 -34Z', { lw: 2.1 });
    eyes(ctx, look, { lash: true, brow: '#2a1a16', y: -41 });
    shape(ctx, '#f0846a', oval(2, -35, 3, 2), { lw: 0 });
    nose(ctx, '#c98352', 12, -35.5, 2.2);
    mouth(ctx, look, 9.5, -31);
    shape(ctx, '#5a3b26', 'M-11 -52C-13 -69 15 -69 13 -52Z', { lw: 2.3, shade: [['#3d2616', 'M-14 -50v-20h9q-4 9 -2 20Z']] });
    shape(ctx, '#e0457b', 'M-11.5 -56q12 4 25 0v4q-12 4 -25 0Z', { lw: 1.7 });
    shape(ctx, '#5a3b26', 'M-19 -52Q1 -58 21 -52Q12 -46 1 -46.5T-19 -52Z', { lw: 2.2 });
  },
  (ctx, look) => {
    llama(ctx, look, '#c08a5a', '#f3d3ae', ['#2f7fd1', '#fff3d6', '#ff8b3d']);
    shape(ctx, '#ffb52e', 'M-16 -45C-18 -62 -5 -66 -1 -68C5 -66 15 -62 13 -50Q-1 -54 -9 -45L-10 -32L-15 -33Z', {
      lw: 2.3,
      shade: [['#e0457b', 'M-20 -56h38v3.4h-38Z'], ['#2bb5a8', 'M-20 -61h38v2.6h-38Z'], ['#00000022', 'M-20 -30v-40h10q-6 18 -2 40Z']],
    });
    shape(ctx, '#e0457b', oval(-1, -69, 4), { lw: 1.9 });
    shape(ctx, '#e0457b', oval(-12.5, -29, 3), { lw: 1.7 });
  },
];

// --- Tumbleweed -------------------------------------------------------------

function cowboyHat(ctx, color, band, { y = -51.5 } = {}) {
  shape(ctx, color, `M-12 ${y}C-14 ${y - 20} -6 ${y - 21} 1 ${y - 17}C8 ${y - 22} 17 ${y - 19} 14 ${y}Z`, {
    lw: 2.4,
    shade: [[tint(color, -0.22), `M-16 ${y + 2}v-26h9q-3 12 -1 26Z`]],
  });
  shape(ctx, band, `M-12.5 ${y - 5}q13 4 27 0v5q-13 4 -27 0Z`, { lw: 1.9 });
  shape(ctx, color, `M-30 ${y - 7}C-20 ${y + 1} 18 ${y + 2} 32 ${y - 7}C27 ${y + 6} 12 ${y + 6} 1 ${y + 6}S-25 ${y + 6} -30 ${y - 7}Z`, { lw: 2.4 });
}

const tumbleweed = [
  (ctx, look) => {
    legs(ctx, { pants: '#3f5f8f', shoe: '#6b3a1c' });
    torso(ctx, '#e8c890', { dark: '#c9a264' });
    shape(ctx, '#7a4a26', 'M-13 -27l7 -2q-1 11 1 20l-10 -1ZM14 -27l-5 -2q3 11 2 20l6 -1Z', { lw: 2 });
    shape(ctx, '#ffcf4a', round(-1, -13, 8, 5.4, 1.4), { lw: 1.6 });
    arms(ctx, look, '#e8c890', SKIN.tan);
    head(ctx, SKIN.tan);
    ear(ctx, SKIN.tan);
    eyes(ctx, look, { brow: '#4a2a14', browW: 3, y: -43 });
    nose(ctx, SKIN.tan, 13, -38, 2.8);
    shape(ctx, '#d8352a', 'M-15 -37Q3 -29 19 -37L16 -28L4 -16L-6 -26Q-13 -28 -15 -37Z', { lw: 2.2, shade: [['#a51f17', 'M-17 -40l6 0q2 10 14 24l-14 -8Z']] });
    ctx.fillStyle = '#fff';
    for (const [x, y] of [[-3, -30], [4, -28], [11, -31], [4, -22]]) {
      ctx.beginPath();
      ctx.arc(x, y, 1.2, 0, 7);
      ctx.fill();
    }
    cowboyHat(ctx, '#a0662f', '#4a2a14');
  },
  (ctx, look) => {
    shape(ctx, '#f07a28', 'M-14 -46C-24 -36 -20 -22 -15 -14C-6 -16 -5 -26 -6 -42Z', { lw: 2.3 });
    legs(ctx, { pants: '#8a5a35', shoe: '#d8352a' });
    torso(ctx, '#3f8fd0');
    line(ctx, 'M-8 -28l5 12M10 -28l-3 12', { lw: 1.6, stroke: '#d9efff' });
    shape(ctx, '#ffd54a', 'M-4 -28l5 5l5 -5l1 7h-12Z', { lw: 1.8 });
    arms(ctx, look, '#3f8fd0', SKIN.light);
    head(ctx, SKIN.light);
    shape(ctx, '#f07a28', 'M-16 -38C-18 -52 -4 -56 8 -54C2 -49 -6 -46 -9 -33Z', { lw: 2.1 });
    eyes(ctx, look, { brow: '#b34f10', lash: true });
    ctx.fillStyle = '#e0834e';
    for (const [x, y] of [[1, -36.5], [3.5, -35], [16, -36.5]]) ctx.fillRect(x, y, 1.4, 1.4);
    nose(ctx, SKIN.light, 12, -37, 2);
    mouth(ctx, look, 9.5, -32, 4.6);
    cowboyHat(ctx, '#d8352a', '#ffffff');
  },
  (ctx, look) => {
    legs(ctx, { pants: '#4a4f5c', shoe: '#20242e' });
    torso(ctx, '#4d9a5a');
    shape(ctx, '#2b2f3a', 'M-13 -27l8 -2q-2 11 0 20l-9 -1ZM14 -27l-4 -2q2 11 1 20l6 -1Z', { lw: 2 });
    shape(ctx, '#ffd54a', star(-6, -19, 5), { lw: 1.4 });
    arms(ctx, look, '#4d9a5a', SKIN.brown);
    head(ctx, SKIN.brown);
    ear(ctx, SKIN.brown);
    eyes(ctx, look, { brow: '#20140d', browW: 3 });
    mouth(ctx, look, 9, -29.5, 3);
    shape(ctx, '#20140d', 'M-1 -32q5 -6 10 -2q5 -4 10 2q4 -1 4 -4q1 8 -6 7q-5 0 -8 -3q-3 3 -8 3q-6 1 -6 -7q1 4 4 4Z', { lw: 1.4 });
    nose(ctx, SKIN.brown, 12.5, -37, 2.9);
    cowboyHat(ctx, '#2b2f3a', '#ffd54a');
  },
];

// --- Geebs ------------------------------------------------------------------

const geebs = [
  (ctx, look) => {
    legs(ctx, { pants: '#7f8ea3', shoe: '#ffffff' });
    torso(ctx, '#2fa866', { wide: 1 });
    shape(ctx, '#24864f', 'M-6 -17h16l2 8h-20Z', { lw: 1.8 });
    line(ctx, 'M-1 -27v7M7 -27v6', { lw: 1.7, stroke: '#fff' });
    arms(ctx, look, '#2fa866', SKIN.light);
    if (look.mood === 'idle') at(ctx, 17, -11, (c) => bottle(c, 0.42));
    head(ctx, SKIN.light);
    shape(ctx, '#7a4c26', 'M-16 -44C-19 -36 -16 -31 -12 -29C-10 -34 -10 -40 -6 -46Z', { lw: 2 });
    ear(ctx, SKIN.light, -6, -39);
    eyes(ctx, look, { lazy: look.mood === 'idle' ? SKIN.light : false, brow: '#7a4c26', y: -41 });
    nose(ctx, SKIN.light, 12.5, -36, 2.5);
    mouth(ctx, look, 10, -31.5);
    shape(ctx, '#7a4c26', 'M6 -28h8q0 6 -4 6t-4 -6Z', { lw: 1.7 });
    shape(ctx, '#2fa866', 'M-16 -48C-17 -68 18 -69 18 -49Z', { lw: 2.4, shade: [['#ffd54a', 'M-20 -58h40v3.6h-40Z'], ['#e2412e', 'M-20 -62.5h40v3.4h-40Z'], ['#00000025', 'M-20 -46v-22h11q-6 10 -3 22Z']] });
    shape(ctx, '#24864f', 'M-18 -52q19 5 38 0v7q-19 5 -38 0Z', { lw: 2.2 });
    line(ctx, 'M-11 -50v5M-4 -49v5M3 -48.5v5M10 -49v5', { lw: 1.4 });
  },
  (ctx, look) => {
    const locks = 'M-14 -50Q-23 -38 -20 -20M-10 -48Q-17 -34 -14 -14M-5 -48Q-10 -36 -8 -19';
    line(ctx, locks, { lw: 8.4 });
    line(ctx, locks, { lw: 4.6, stroke: '#4a2c18' });
    for (const [x, y] of [[-20, -23], [-14, -17], [-8, -22]]) shape(ctx, '#ffd54a', round(x - 2.6, y - 1.5, 5, 3, 1), { lw: 1.2 });
    legs(ctx, { pants: '#c9a35e', shoe: '#6b3a1c' });
    torso(ctx, '#ff9d2b');
    for (const [x, y, r, c] of [[1, -17, 8, '#ffe14a'], [1, -17, 5.2, '#e2412e'], [1, -17, 2.6, '#7c4dff']]) shape(ctx, c, oval(x, y, r, r * 0.9), { lw: 0 });
    arms(ctx, look, '#ff9d2b', SKIN.dark);
    head(ctx, '#9a5d36');
    eyes(ctx, look, { brow: '#2c190c' });
    if (look.mood === 'idle' || look.mood === 'aim') {
      shape(ctx, '#7ddc6a', oval(5, -42.5, 5.8), { lw: 2, shade: [['#ffffff88', oval(3, -45, 2.4, 1.6)]] });
      shape(ctx, '#7ddc6a', oval(15, -42.5, 5.3), { lw: 2, shade: [['#ffffff88', oval(13, -45, 2.2, 1.5)]] });
    }
    nose(ctx, '#9a5d36', 12, -36, 2.7);
    mouth(ctx, look, 9.5, -31, 5);
    shape(ctx, '#4a2c18', 'M-16 -47C-20 -62 -4 -68 4 -64C14 -66 21 -57 18 -48Z', { lw: 2.3 });
    line(ctx, 'M-8 -62q0 7 -4 10M0 -64q2 7 0 11M9 -63q3 6 2 10', { lw: 1.6 });
    shape(ctx, '#e2412e', 'M-17 -52q18 5 36 0v6q-18 4 -36 0Z', { lw: 2, shade: [['#ffd54a', 'M-18 -50.4q18 5 38 0v2.6q-19 4 -38 0Z'], ['#2fa866', 'M-18 -47.5q18 5 38 0v4q-19 4 -38 0Z']] });
  },
  (ctx, look) => {
    legs(ctx, { pants: '#2f8be0', shoe: '#ffffff' });
    shape(ctx, '#a9e4ffee', 'M-15 -10V-40C-15 -50 -8 -52 -7 -58H9C10 -52 18 -50 18 -40V-10Q1 -4 -15 -10Z', {
      lw: 2.5,
      shade: [
        ['#4fb4f0', 'M-18 -4V-30Q-8 -34 1 -30T20 -30V-4Z'],
        ['#ffffff', 'M-18 -24h40v11h-40Z'],
        ['#2fa866', 'M-18 -21.5h40v5.5h-40Z'],
        ['#ffffffaa', 'M-11 -46q-2 14 0 34h-3v-34Z'],
      ],
    });
    arms(ctx, look, '#4fb4f0', '#a9e4ff');
    eyes(ctx, look, { x: 3, y: -41, gap: 9.5, r: 4.4, brow: '#1b5a8a' });
    mouth(ctx, look, 8.5, -31, 4.5);
    shape(ctx, '#2f8be0', round(-9, -67, 20, 10, 3), { lw: 2.3 });
    line(ctx, 'M-4 -65v6M1 -65v6M6 -65v6', { lw: 1.4 });
  },
];

export function bottle(ctx, s = 1, cap = '#2f8be0', liquid = '#7cd0fb') {
  at(
    ctx,
    0,
    0,
    (c) =>
      [
        ['#d6f3ff', 'M-8 0V-24C-8 -30 -4 -31 -4 -36H4C4 -31 8 -30 8 -24V0Q0 3 -8 0Z', [[liquid, 'M-10 4V-18Q0 -21 10 -18V4Z'], ['#ffffffcc', 'M-6 -24h2.4v20h-2.4Z']]],
        [cap, 'M-4.5 -42h9v6h-9Z'],
      ].forEach(([fill, d, shade]) => shape(c, fill, d, { lw: 2.1 / Math.max(s, 0.7), shade })),
    { sx: s },
  );
}

// --- The Rock ---------------------------------------------------------------

const rock = [
  (ctx, look) => {
    shape(ctx, '#38d6e8', 'M-13 -28l-9 -13l8 -3l7 12Z', { lw: 2, shade: [['#b8f6ff', 'M-22 -41l4 -2l6 14Z']] });
    shape(ctx, '#6b7683', 'M-12 -12h9l1 12h-13ZM3 -12h9l5 12h-13Z', { lw: 2.2 });
    shape(ctx, '#8a96a3', 'M-15 -26L-4 -31L13 -29L17 -12L9 -7L-11 -7L-17 -14Z', { lw: 2.4, shade: [['#66717e', 'M-20 -34h12l-2 14l4 16h-16Z'], ['#a9b4bf', 'M2 -31l11 2l2 8l-8 -3Z']] });
    line(ctx, 'M2 -26l3 6l-3 5', { lw: 1.6 });
    if (look.mood !== 'aim') {
      const y = look.mood === 'cheer' || look.mood === 'fly' ? -38 : -13;
      for (const x of [-19, 19]) shape(ctx, '#7b8794', `M${x - 5} ${y - 3}l4 -4l6 2l1 6l-5 4l-6 -2Z`, { lw: 2.1 });
    }
    shape(ctx, '#97a3af', 'M-15 -34L-17 -49L-9 -60L7 -62L18 -54L20 -38L13 -28L-7 -27Z', {
      lw: 2.6,
      shade: [['#707c89', 'M-22 -24v-42h13l-3 16l5 26Z'], ['#b9c3cd', 'M-6 -60l12 -4l12 9l-9 3Z']],
    });
    line(ctx, 'M-10 -52l4 4l-2 6', { lw: 1.7 });
    eyes(ctx, look, { x: 4, y: -44, gap: 10, r: 4, tall: 4.4, brow: null, pupil: '#0c6a78' });
    shape(ctx, '#66717e', look.mood === 'fly' ? 'M-2 -54l22 0l-1 4h-20Z' : 'M-2 -52l11 3l10 -4l0 5l-10 3l-11 -2Z', { lw: 2 });
    line(ctx, look.mood === 'cheer' ? 'M3 -35l4 3h7l3 -4' : look.mood === 'idle' ? 'M4 -34l9 1l3 -2' : 'M4 -33h11', { lw: 2.4 });
    shape(ctx, '#6fb544', 'M-10 -60q4 -5 8 -2q5 -4 9 -0.5q-3 5 -8 3q-5 3 -9 -0.5Z', { lw: 1.8 });
  },
  (ctx, look) => {
    if (look.mood !== 'aim') {
      line(ctx, 'M-22 -2L-15 -46', { lw: 5.6 });
      line(ctx, 'M-22 -2L-15 -46', { lw: 2.6, stroke: '#a8703c' });
      shape(ctx, '#aeb8c2', 'M-30 -43Q-15 -55 0 -42Q-15 -49 -30 -43Z', { lw: 2.1 });
    }
    legs(ctx, { pants: '#4a5f8a', shoe: '#5a3820' });
    torso(ctx, '#d9542b');
    line(ctx, 'M-7 -28v18M8 -28v18', { lw: 4.6 });
    line(ctx, 'M-7 -28v18M8 -28v18', { lw: 2.2, stroke: '#4a5f8a' });
    arms(ctx, look, '#d9542b', SKIN.tan);
    head(ctx, SKIN.tan);
    eyes(ctx, look, { brow: '#dfe3e6', browW: 3.4, y: -41 });
    shape(ctx, '#c9ced4', 'M-15 -43C-18 -28 -10 -12 4 -10C14 -12 20 -26 18 -36C13 -31 9 -35 5 -32C-1 -30 -7 -33 -8 -44Z', { lw: 2.2, shade: [['#9fa7af', 'M-17 -46C-20 -26 -8 -8 4 -8C-4 -20 -9 -30 -7 -46Z']] });
    nose(ctx, SKIN.tan, 13, -36, 3.4);
    shape(ctx, '#ffc52e', 'M-16 -48C-17 -68 19 -68 19 -48Z', { lw: 2.4, shade: [['#db9410', 'M-20 -46v-22h11q-6 10 -2 22Z']] });
    shape(ctx, '#ffc52e', 'M-19 -50q22 5 45 1q1 5 -4 6q-20 3 -40 -2Z', { lw: 2.2 });
    line(ctx, 'M1 -63v12', { lw: 2, stroke: '#a86c08' });
    shape(ctx, '#fff7b8', oval(13, -56, 4.6), { lw: 2.1 });
  },
  (ctx, look) => {
    legs(ctx, { pants: '#a58452', shoe: '#5a3820' });
    torso(ctx, '#c9b07a');
    shape(ctx, '#2a8a94', 'M-13 -27l8 -2q-2 11 0 20l-9 -1ZM14 -27l-4 -2q2 11 1 20l6 -1Z', { lw: 2 });
    arms(ctx, look, '#c9b07a', SKIN.brown);
    if (look.mood === 'idle') at(ctx, 18, -12, (c) => {
      line(c, 'M0 4L4 -8', { lw: 4.6 });
      line(c, 'M0 4L4 -8', { lw: 2, stroke: '#a8703c' });
      shape(c, '#aeb8c2', 'M-1 -13l11 3l-1 5l-11 -3Z', { lw: 1.8 });
    });
    head(ctx, '#b97a4a');
    shape(ctx, '#33201a', 'M-16 -42C-19 -34 -15 -28 -11 -28C-10 -34 -9 -40 -5 -46Z', { lw: 2 });
    ear(ctx, '#b97a4a', -6, -39);
    eyes(ctx, look, { brow: '#33201a', lash: true, y: -41 });
    nose(ctx, '#b97a4a', 12, -35.5, 2.3);
    mouth(ctx, look, 9.5, -31);
    shape(ctx, '#e0cd96', 'M-14 -50C-14 -68 16 -68 16 -50Z', { lw: 2.4, shade: [['#bda566', 'M-18 -48v-22h10q-5 10 -2 22Z']] });
    shape(ctx, '#e0cd96', 'M-22 -50Q1 -57 26 -49Q14 -43 1 -44T-22 -50Z', { lw: 2.3 });
    // Goggles pushed up on the brim.
    line(ctx, 'M-14 -54q15 4 30 0', { lw: 3.4, stroke: '#5a3820' });
    for (const x of [2, 12]) shape(ctx, '#7fe9f5', oval(x, -55, 5.2), { lw: 2.2, shade: [['#ffffffaa', oval(x - 1.5, -57, 2, 1.4)]] });
  },
];

const CREW_ART = { wizard, boot, slug, tugboat, nuggets, lama, tumbleweed, geebs, rock };

/** look: { mood: 'idle' | 'aim' | 'cheer' | 'fly' | 'hurt', blink } */
export function drawCrew(ctx, theme, slot, look = {}) {
  CREW_ART[theme][slot](ctx, { mood: 'idle', blink: false, ...look });
}

const HANDS = {
  wizard: [SKIN.light, SKIN.brown, SKIN.light],
  boot: [SKIN.light, SKIN.light, SKIN.tan],
  slug: ['#6cc63a', '#c86bff', '#2fb8a6'],
  tugboat: [SKIN.tan, '#f0c08d', '#ffe0b0'],
  nuggets: ['#f0a63a', '#ffffff', '#d9862c'],
  lama: ['#fffaf0', '#c98352', '#c08a5a'],
  tumbleweed: [SKIN.tan, SKIN.light, SKIN.brown],
  geebs: [SKIN.light, SKIN.dark, '#a9e4ff'],
  rock: ['#8a96a3', SKIN.tan, '#b97a4a'],
};

/** Held at the chest so the face stays visible; the muzzle sits about 27 out. */
export function drawLauncher(ctx, theme, slot, color, angle, recoil = 0) {
  const hand = HANDS[theme][slot];
  at(
    ctx,
    2,
    -26,
    (c) => {
      c.translate(-recoil, 0);
      shape(c, color, round(-7, -4.5, 28, 9, 3), { lw: 2.2, shade: [['#00000033', 'M-9 1h34v5h-34Z'], ['#ffffff77', 'M-5 -3h24v1.8h-24Z']] });
      shape(c, tint(color, -0.3), round(18, -6.5, 8, 13, 2.5), { lw: 2.2 });
      shape(c, '#ffd54a', round(6, -5.8, 4, 11.6, 1.5), { lw: 1.7 });
      shape(c, hand, oval(12, 5, 3.8), { lw: 1.9 });
      shape(c, hand, oval(-3, 4.5, 3.8), { lw: 1.9 });
    },
    { rotate: (-angle * Math.PI) / 180 },
  );
}
