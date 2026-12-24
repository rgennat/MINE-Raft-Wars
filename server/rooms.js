import { ROOM, TIMING } from '../shared/constants.js';
import { Room } from './room.js';
import { cleanCode } from './validate.js';

const MAX_ROOMS = 5000;

export class RoomManager {
  constructor({ timing = TIMING, rng = Math.random, now = Date.now, send } = {}) {
    this.options = { timing, rng, now, send };
    this.rooms = new Map();
    this.sweeper = setInterval(() => this.sweep(), 5 * 60_000);
    this.sweeper.unref?.();
  }

  newCode() {
    const { rng } = this.options;
    for (;;) {
      let code = '';
      for (let i = 0; i < ROOM.CODE_LENGTH; i++) code += ROOM.CODE_ALPHABET[Math.floor(rng() * ROOM.CODE_ALPHABET.length)];
      if (!this.rooms.has(code)) return code;
    }
  }

  create() {
    if (this.rooms.size >= MAX_ROOMS) this.sweep();
    if (this.rooms.size >= MAX_ROOMS) return null;
    const room = new Room(this.newCode(), { ...this.options, onEmpty: (r) => this.rooms.delete(r.code) });
    this.rooms.set(room.code, room);
    return room;
  }

  get(value) {
    const code = cleanCode(value);
    return code ? this.rooms.get(code) : undefined;
  }

  /** Drop rooms that have had nobody online for 24 hours. */
  sweep() {
    const { now, timing } = this.options;
    for (const room of this.rooms.values()) {
      if (room.online.length || now() - room.emptySince < timing.ROOM_TTL_MS) continue;
      room.dispose();
      this.rooms.delete(room.code);
    }
  }

  dispose() {
    clearInterval(this.sweeper);
    for (const room of this.rooms.values()) room.dispose();
    this.rooms.clear();
  }
}
