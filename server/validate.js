import { AIM, ROOM } from '../shared/constants.js';

const CODE = new RegExp(`^[${ROOM.CODE_ALPHABET}]{${ROOM.CODE_LENGTH}}$`);

export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const isId = (v) => typeof v === 'string' && v.length > 0 && v.length <= 64;

export function cleanCode(value) {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return CODE.test(code) ? code : null;
}

export function cleanName(value) {
  if (typeof value !== 'string') return null;
  const name = value
    .normalize('NFC')
    .replace(/[\p{C}<>]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  return [...name].slice(0, ROOM.NAME_MAX).join('').trim() || null;
}

const inRange = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

/** Angle and power as sent by the client, or null if either is out of range. */
export function cleanAim(payload) {
  if (!isObject(payload)) return null;
  const { angle, power } = payload;
  if (!inRange(angle, AIM.MIN_ANGLE, AIM.MAX_ANGLE) || !inRange(power, AIM.MIN_POWER, AIM.MAX_POWER)) return null;
  return { angle: Math.round(angle * 100) / 100, power: Math.round(power * 100) / 100 };
}

/** Allows `burst` events at once, refilling at `perSecond`. */
export function rateLimiter(burst, perSecond, now = Date.now) {
  let tokens = burst;
  let last = now();
  return () => {
    const t = now();
    tokens = Math.min(burst, tokens + ((t - last) / 1000) * perSecond);
    last = t;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}
