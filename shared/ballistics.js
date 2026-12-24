import { AIM, CREW, PHYSICS, WORLD } from './constants.js';

/**
 * Where a raft of the given width floats. The gap between the two front edges
 * is always the same, so wide squad rafts grow outward.
 */
export function placement(side, width) {
  const dir = side === 'left' ? 1 : -1;
  return { dir, cx: -dir * (WORLD.GAP / 2 + width / 2) };
}

/** Wide squad rafts need more reach; 1v1 distances always use a scale of 1. */
export function rangeScale(leftWidth, rightWidth) {
  const span = WORLD.GAP + leftWidth + rightWidth;
  return Math.max(1, Math.sqrt((span * 1.1) / 1250));
}

export const launchSpeed = (weapon, power, scale = 1) => weapon.speed * scale * (weapon.floor + (1 - weapon.floor) * (power / 100));

/** Muzzle position and velocity for a crew member standing at (x, y). */
export function launchState({ x, y, dir, weapon, angle, power, scale = 1 }) {
  const a = (angle * Math.PI) / 180;
  const speed = launchSpeed(weapon, power, scale);
  return {
    x: x + dir * Math.cos(a) * CREW.BARREL,
    y: y - CREW.SHOULDER - Math.sin(a) * CREW.BARREL,
    vx: dir * Math.cos(a) * speed,
    vy: -Math.sin(a) * speed,
    g: PHYSICS.GRAVITY * weapon.gravity,
  };
}

/** Evenly spaced dots along the first stretch of the arc. Deliberately short. */
export function previewDots(launch) {
  const dots = [];
  const step = AIM.PREVIEW_LENGTH / AIM.PREVIEW_DOTS;
  let { x, y, vy } = launch;
  let travelled = 0;
  while (dots.length < AIM.PREVIEW_DOTS && y < WORLD.WATER_Y) {
    const nx = x + launch.vx * PHYSICS.DT;
    const ny = y + vy * PHYSICS.DT + 0.5 * launch.g * PHYSICS.DT ** 2;
    vy += launch.g * PHYSICS.DT;
    travelled += Math.hypot(nx - x, ny - y);
    x = nx;
    y = ny;
    if (travelled >= step * (dots.length + 1)) dots.push({ x, y });
  }
  return dots;
}

export const clampAim = (angle, power) => ({
  angle: Math.min(AIM.MAX_ANGLE, Math.max(AIM.MIN_ANGLE, angle)),
  power: Math.min(AIM.MAX_POWER, Math.max(AIM.MIN_POWER, power)),
});
