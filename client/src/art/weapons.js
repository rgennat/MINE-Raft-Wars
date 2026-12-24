import { INK, at, line, oval, rect, round, shape, star, tint } from './ink.js';

// Projectiles, drawn around (0, 0) and flying toward +x. The same drawings are
// the weapon icons in the HUD and the shop.

const stick = (ctx, x) => {
  shape(ctx, '#e2412e', round(-13, x - 3.6, 24, 7.2, 1.6), { lw: 2.1, shade: [['#a51f17', rect(-14, x + 0.8, 26, 4)]] });
  shape(ctx, '#ffd9b0', oval(11, x, 1.7, 3.4), { lw: 1.6 });
};

const banana = (ctx) => {
  shape(ctx, '#ffe14a', 'M-13 -5C-8 8 7 9 14 -5L11 -8C6 1 -5 1 -10 -8Z', { lw: 2.3, shade: [['#e0b01c', 'M-15 2Q0 12 16 0V12H-15Z']] });
  shape(ctx, '#6b4a1c', 'M10 -8l4 -4l3 2l-3 5Z', { lw: 1.6 });
};

const flame = (ctx, s = 1) =>
  at(ctx, 0, 0, (c) => {
    shape(c, '#ff7a1a', 'M12 0C12 9 4 13 -4 11C-14 12 -20 6 -32 9C-26 3 -30 0 -36 -3C-26 -3 -24 -8 -30 -13C-18 -11 -12 -12 -4 -12C6 -12 12 -8 12 0Z', { lw: 2.5 });
    shape(c, '#ffd22e', 'M9 0C9 6 3 9 -3 8C-10 8 -14 4 -22 4C-17 0 -20 -3 -22 -6C-14 -5 -10 -8 -3 -8C4 -8 9 -5 9 0Z', { lw: 0 });
    shape(c, '#fff7c4', oval(1, 0, 5), { lw: 0 });
  }, { sx: s });

const blob = (ctx, color, r = 10) => {
  shape(ctx, color, `M${r} 0C${r} ${r * 0.9} ${-r * 0.2} ${r * 1.1} ${-r * 0.7} ${r * 0.7}C${-r * 1.3} ${r * 0.8} ${-r * 1.7} ${r * 0.2} ${-r * 2} ${r * 0.3}C${-r * 1.6} ${-r * 0.2} ${-r * 1.3} ${-r * 0.6} ${-r * 0.7} ${-r * 0.8}C${-r * 0.1} ${-r * 1.1} ${r} ${-r * 0.8} ${r} 0Z`, { lw: 2.4, shade: [[tint(color, -0.22), rect(-r * 2, r * 0.3, r * 3.2, r)], [tint(color, 0.6), oval(r * 0.25, -r * 0.45, r * 0.32, r * 0.2)]] });
};

const ART = {
  tennis_ball(ctx) {
    shape(ctx, '#d6ee3a', oval(0, 0, 8.5), { lw: 2.3, shade: [['#a9c41c', 'M-10 3Q0 8 10 2V10H-10Z']] });
    line(ctx, 'M-5.5 -6.5q5 6.5 0 13M5.5 -6.5q-5 6.5 0 13', { lw: 1.7, stroke: '#ffffff' });
  },
  grenade(ctx) {
    shape(ctx, '#5c7a35', oval(0, 2, 8.5, 10), { lw: 2.3, shade: [['#3f5722', rect(-10, 5, 20, 9)], ['#8aac56', oval(-3, -3, 2.4, 3.4)]] });
    line(ctx, 'M-8 0h16M-7.5 6h15M-3 -6v17M3.5 -6v17', { lw: 1.4 });
    shape(ctx, '#98a3ae', rect(-4, -13, 8, 6), { lw: 2 });
    line(ctx, 'M4 -11q9 0 8 9', { lw: 4 });
    line(ctx, 'M4 -11q9 0 8 9', { lw: 1.8, stroke: '#c3ccd6' });
    line(ctx, oval(-7, -11, 3), { lw: 1.9, stroke: '#ffd54a' });
  },
  rocket(ctx) {
    shape(ctx, '#ff9d2b', 'M-14 -5L-28 -2L-22 0L-30 3L-14 5Z', { lw: 1.9, shade: [['#ffe14a', 'M-14 -2L-22 0L-14 2Z']] });
    shape(ctx, '#e2412e', 'M-15 -11L-3 -5V5L-15 11L-12 0Z', { lw: 2.2 });
    shape(ctx, '#eef1f5', 'M-14 -5.5H4C10 -5 15 -2.5 18 0C15 2.5 10 5 4 5.5H-14Z', { lw: 2.3, shade: [['#b9c2cc', rect(-15, 1.5, 34, 5)], ['#e2412e', rect(7, -8, 14, 16)]] });
    shape(ctx, '#5ab4ea', oval(0, 0, 2.6), { lw: 1.6 });
  },
  magic_fireball: (ctx) => flame(ctx),
  cosmic_orb(ctx, t = 0) {
    shape(ctx, '#7c4dff44', oval(0, 0, 16), { lw: 0 });
    shape(ctx, '#3b1f8f', oval(0, 0, 10.5), { lw: 2.4, shade: [['#7c4dff', oval(-2, -3, 7, 6)], ['#d7c4ff', oval(-4, -5, 3, 2)]] });
    at(ctx, 0, 0, (c) => {
      line(c, 'M-17 0a17 6 0 1 0 34 0', { lw: 4 });
      line(c, 'M-17 0a17 6 0 1 0 34 0', { lw: 1.9, stroke: '#6fe3ff' });
    }, { rotate: -0.4 + Math.sin(t * 3) * 0.2 });
    shape(ctx, '#fff3b0', star(4, 3, 2.8), { lw: 0 });
  },
  seismic_boot_stomp(ctx) {
    at(ctx, 0, 0, (c) => {
      shape(c, '#c23b22', 'M-13 -18H3V-4C9 -3 17 -2 18 7V10H-13Z', { lw: 2.6, shade: [['#8f2411', rect(-15, -20, 7, 34)], ['#d5dbe2', rect(9, -6, 12, 18)]] });
      shape(c, '#3a2016', 'M-15 9H20V15H-15Z', { lw: 2.3 });
      shape(c, '#fff3d6', round(-15, -22, 20, 6, 3), { lw: 2.1 });
      line(c, 'M-4 -11l7 2M-3 -5l7 1', { lw: 2, stroke: '#ffe9b0' });
    }, { rotate: 0.25 });
  },
  ricochet_viking_axe(ctx) {
    line(ctx, 'M-14 12L10 -12', { lw: 6 });
    line(ctx, 'M-14 12L10 -12', { lw: 2.9, stroke: '#a8703c' });
    shape(ctx, '#d5dbe2', 'M2 -12L10 -4C18 0 22 -4 21 -13C14 -9 12 -11 11 -12C10 -13 9 -16 13 -22C4 -22 0 -18 2 -12Z', { lw: 2.3, shade: [['#98a3ae', 'M0 -14l12 12l3 -6l-8 -9Z']] });
  },
  corrosive_slime_glob(ctx) {
    blob(ctx, '#8be33c', 11);
    for (const [x, y, r] of [[2, 3, 2], [-5, -2, 1.6], [5, -2, 1.4]]) shape(ctx, '#e9ffb8', oval(x, y, r), { lw: 1 });
  },
  salt_mortar(ctx) {
    shape(ctx, '#ffffff', 'M-9 12L-7 -7H7L9 12Z', { lw: 2.4, shade: [['#d6e2ee', rect(-10, -8, 6, 22)], ['#5ab4ea', rect(-10, 0, 20, 6)]] });
    shape(ctx, '#98a3ae', 'M-7 -7C-7 -17 7 -17 7 -7Z', { lw: 2.3 });
    for (const x of [-3, 0, 3]) shape(ctx, INK, oval(x, -11, 0.9), { lw: 0 });
  },
  banana_cluster_bomb(ctx) {
    at(ctx, 0, -5, banana, { rotate: -0.5 });
    at(ctx, 0, 5, banana, { rotate: 0.35 });
    at(ctx, 1, 0, banana);
    shape(ctx, '#6b4a1c', oval(13, -8, 3.6), { lw: 1.9 });
  },
  harbor_torpedo(ctx) {
    shape(ctx, '#e2412e', 'M-20 -10L-11 -4V4L-20 10Z', { lw: 2.2 });
    shape(ctx, '#7d8896', 'M-15 -6.5H8C15 -6 18 -3 18 0S15 6 8 6.5H-15Z', { lw: 2.4, shade: [['#59636f', rect(-16, 1, 36, 7)], ['#e2412e', rect(9, -9, 12, 18)], ['#ffffff88', rect(-12, -4.5, 20, 1.8)]] });
    line(ctx, 'M-8 -6.5v13', { lw: 1.6 });
  },
  buffalo_napalm(ctx) {
    shape(ctx, '#e8501f', 'M-7 13V-3C-7 -8 -3 -8 -3 -13H3C3 -8 7 -8 7 -3V13Z', { lw: 2.4, shade: [['#b23510', rect(-8, -14, 5, 30)], ['#fff3d6', rect(-8, 0, 16, 9)]] });
    shape(ctx, '#ff7a1a', 'M0 1q5 3 3 6q-3 2 -6 0q-1 -3 3 -6Z', { lw: 0 });
    shape(ctx, '#3fa845', 'M-2.5 -13L0 -20L2.5 -13Z', { lw: 2 });
  },
  diamond_shatter(ctx) {
    shape(ctx, '#6fe3ff', 'M17 0L6 -9H-7L-14 0L-7 9H6Z', { lw: 2.4, shade: [['#d9faff', 'M17 0L6 -9H-7L-2 0Z'], ['#38b6dc', 'M-14 0L-7 9H6L-2 0Z']] });
    line(ctx, 'M-14 0H17M-2 0L6 -9M-2 0L6 9', { lw: 1.3 });
  },
  supersonic_spitball(ctx) {
    line(ctx, 'M-14 -5H-30M-14 0H-36M-14 5H-28', { lw: 2.4, stroke: '#ffffff' });
    shape(ctx, '#c9f5ff', 'M13 0C12 8 2 10 -5 8C-12 7 -14 3 -20 2C-14 -3 -12 -7 -5 -8C2 -10 12 -8 13 0Z', { lw: 2.3, shade: [['#7ed4ea', rect(-20, 2, 36, 9)], ['#ffffff', oval(3, -4, 4, 2)]] });
  },
  wooly_bounce_bomb(ctx) {
    shape(ctx, '#fffaf0', 'M-10 -5C-14 -11 -6 -16 -2 -12C2 -17 10 -13 9 -8C15 -7 15 1 11 3C13 9 6 14 1 11C-3 15 -11 12 -10 6C-16 4 -15 -4 -10 -5Z', { lw: 2.4, shade: [['#e3d6bf', rect(-16, 4, 32, 12)]] });
    line(ctx, 'M-6 -2q3 -4 6 0t6 0M-5 5q3 -4 5 0t5 0', { lw: 1.8, stroke: '#e0457b' });
    line(ctx, 'M7 -10q5 -8 9 -5', { lw: 2.2 });
    shape(ctx, '#ffb52e', star(17, -15, 5, 0.45, 6), { lw: 1.5 });
  },
  dynamite_bundle(ctx) {
    for (const y of [-7.5, 7.5, 0]) stick(ctx, y);
    shape(ctx, '#3a3f4a', rect(-4, -12, 6, 24), { lw: 2 });
    line(ctx, 'M11 0q8 -2 8 -11', { lw: 2.2 });
    shape(ctx, '#ffe14a', star(19, -14, 5.5, 0.45, 6), { lw: 1.6 });
  },
  six_shooter_fan(ctx) {
    for (const [y, r] of [[-7, -0.14], [7, 0.14], [0, 0]]) at(ctx, y ? -2 : 3, y, (c) => shape(c, '#e0a53a', 'M-9 -3.4H4Q11 -2 12 0Q11 2 4 3.4H-9Z', { lw: 2, shade: [['#a86c12', rect(-10, 0.8, 24, 4)], ['#c3ccd6', rect(4, -5, 10, 10)]] }), { rotate: r });
  },
  bubble_lift(ctx, t = 0) {
    shape(ctx, '#bfeeffaa', oval(0, 0, 12 + Math.sin(t * 9) * 0.6, 12 - Math.sin(t * 9) * 0.6), { lw: 2.2, stroke: '#2f7fb5' });
    line(ctx, 'M-7 -4q2 -5 7 -5', { lw: 2.6, stroke: '#ffffff' });
    shape(ctx, '#ffffff', oval(5, 5, 2), { lw: 0 });
    shape(ctx, '#bfeeff', oval(12, -10, 4), { lw: 1.8, stroke: '#2f7fb5' });
  },
  dense_smoke_cloud(ctx) {
    shape(ctx, '#2fa866', round(-9, -7, 18, 19, 3), { lw: 2.3, shade: [['#1f7a48', rect(-10, -8, 6, 22)], ['#ffffff', rect(-10, 0, 20, 5)]] });
    shape(ctx, '#98a3ae', round(-6, -12, 12, 5, 2), { lw: 2 });
    for (const [x, y, r] of [[-12, -14, 5], [-4, -18, 6], [4, -15, 4]]) shape(ctx, '#e9edf2', oval(x, y, r), { lw: 1.9 });
  },
  stalagmite_spear(ctx) {
    shape(ctx, '#8a96a3', 'M24 0L4 -6L-20 -4L-16 0L-20 4L4 6Z', { lw: 2.4, shade: [['#66717e', 'M24 0L-20 0V8L4 8Z'], ['#38d6e8', 'M24 0L8 -5L10 0L8 5Z']] });
    line(ctx, 'M-8 -5l3 5l-3 5', { lw: 1.6 });
  },
  tectonic_boulder(ctx) {
    shape(ctx, '#8a7a6b', 'M-13 -5L-6 -13L5 -13L13 -5L13 6L5 13L-7 12L-14 4Z', { lw: 2.6, shade: [['#63564a', 'M-16 3L0 6L16 2V16H-16Z'], ['#b3a392', 'M-6 -13L5 -13L9 -9L-6 -7Z']] });
    line(ctx, 'M-3 -7l3 5l-5 4M6 -2l4 3', { lw: 1.7 });
    line(ctx, 'M-8 6l5 1l3 -2l5 3', { lw: 1.8, stroke: '#ff8b3d' });
  },
};

const SPIN = { tennis_ball: 9, grenade: 7, ricochet_viking_axe: 16, banana_cluster_bomb: 8, wooly_bounce_bomb: 7, dynamite_bundle: 8, tectonic_boulder: 4, salt_mortar: 5, buffalo_napalm: 8, dense_smoke_cloud: 5, seismic_boot_stomp: 0, bubble_lift: 0, cosmic_orb: 0 };

/** Draw a projectile in flight: spinning ones spin, the rest point where they fly. */
export function drawProjectile(ctx, id, { heading = 0, t = 0, dir = 1, child = false } = {}) {
  const spin = SPIN[id];
  const rotate = spin === undefined ? heading : spin * t * dir;
  const flip = spin === 0 ? dir : 1;
  at(ctx, 0, 0, (c) => (child && id === 'banana_cluster_bomb' ? banana(c) : id === 'six_shooter_fan' ? at(c, 0, 0, (q) => shape(q, '#e0a53a', 'M-9 -3.4H4Q11 -2 12 0Q11 2 4 3.4H-9Z', { lw: 2, shade: [['#c3ccd6', rect(4, -5, 10, 10)]] })) : ART[id](c, t)), { rotate, sx: flip, sy: 1 });
}

export function drawIcon(ctx, id, size) {
  const small = { tennis_ball: 1.35, magic_fireball: 0.78, supersonic_spitball: 0.85, stalagmite_spear: 0.85, seismic_boot_stomp: 0.95, corrosive_slime_glob: 1, rocket: 0.9 }[id] ?? 1.05;
  const shift = { magic_fireball: 9, supersonic_spitball: 9, rocket: 5, corrosive_slime_glob: 4 }[id] ?? 0;
  at(ctx, size / 2, size / 2, (c) => at(c, shift, 0, (q) => ART[id](q, 0)), { sx: (size / 48) * small, rotate: ['rocket', 'harbor_torpedo', 'diamond_shatter', 'stalagmite_spear', 'supersonic_spitball', 'magic_fireball', 'six_shooter_fan'].includes(id) ? -0.6 : 0 });
}

