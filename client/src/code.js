import { ROOM } from '../../shared/constants.js';

const bad = new RegExp(`[^${ROOM.CODE_ALPHABET}]`, 'g');

/** Keep only characters a room code can contain. */
export const typedCode = (text) => text.toUpperCase().replace(bad, '').slice(0, ROOM.CODE_LENGTH);

/** A full room code, or null. */
export const cleanCode = (text) => {
  const code = text.trim().toUpperCase();
  return typedCode(code) === code && code.length === ROOM.CODE_LENGTH ? code : null;
};
