import { line, oval, shape } from '../ink.js';

const YELLOW = '#ffd52e';
const SHADE = '#eda912';

export function drawDuck(ctx, layer) {
  if (layer === 'front') return;
  // Tail
  shape(ctx, YELLOW, 'M-84 -28C-100 -34 -110 -46 -107 -58C-98 -54 -86 -50 -74 -34Z', { lw: 3, shade: [[SHADE, 'M-110 -40L-86 -30l0 8l-26 0Z']] });
  // Head, low enough that it clearly isn't cover
  shape(ctx, YELLOW, 'M70 -20C74 -34 78 -36 79 -46C80 -62 110 -64 112 -45C113 -31 104 -26 102 -14Z', { lw: 3, shade: [[SHADE, 'M66 -10v-28l14 -2q-4 14 6 30Z'], ['#fff3a6', oval(92, -54, 7, 3.4)]] });
  shape(ctx, '#ff8b22', 'M108 -46C118 -50 128 -46 127 -41C124 -35 112 -35 107 -38Z', { lw: 2.6, shade: [['#d9650a', 'M104 -41q12 3 24 0v8h-24Z']] });
  shape(ctx, '#ffffff', oval(100, -47, 4.8, 5.6), { lw: 2.2 });
  shape(ctx, '#231815', oval(101.6, -46.4, 2.4, 2.9), { lw: 0 });
  shape(ctx, '#ffffff', oval(102.4, -47.8, 0.9), { lw: 0 });
  // Inflatable ring
  shape(ctx, YELLOW, 'M-98 -10C-100 -28 -88 -34 -74 -34H76C92 -34 101 -26 99 -8C96 12 78 18 50 18H-52C-80 18 -96 10 -98 -10Z', {
    lw: 3.2,
    shade: [
      [SHADE, 'M-104 -2Q0 14 104 -4V24H-104Z'],
      ['#fff3a6', 'M-84 -25Q0 -31 80 -25Q84 -21 78 -20Q0 -26 -80 -20Q-88 -21 -84 -25Z'],
    ],
  });
  line(ctx, 'M-74 -34H76', { lw: 3.2 });
  // Wing
  shape(ctx, '#ffe25c', 'M-44 -14C-30 -22 14 -22 28 -15C24 -6 14 -8 12 -3C4 2 -4 -2 -8 2C-24 4 -40 -2 -44 -14Z', { lw: 2.6 });
  line(ctx, 'M-54 -32q-5 14 -1 30M56 -32q6 14 1 30', { lw: 1.8, stroke: '#c98506' });
  shape(ctx, '#ffffff', oval(-70, -12, 4), { lw: 2.2 });
}
