// World units are roughly CSS pixels at zoom 1. The y axis points down and the
// water line is y = 0, so everything above the water has a negative y.

export const PHYSICS = {
  DT: 1 / 120,
  KEYFRAME_EVERY: 4,
  GRAVITY: 400,
  CREW_GRAVITY: 900,
  DECK_FRICTION: 520,
  SLIME_FRICTION: 0.42,
  LANDING_KEEP: 0.72,
  FALL_DAMAGE: 8,
  FALL_HEIGHT: 40,
  MAX_SHOT_SECONDS: 14,
};

export const WORLD = {
  WATER_Y: 0,
  DECK_Y: -34,
  MODULE_W: 200,
  GAP: 500,
};

export const CREW = {
  MAX_HP: 100,
  HALF_W: 15,
  HEIGHT: 58,
  SHOULDER: 33,
  BARREL: 27,
};

export const AIM = {
  MIN_ANGLE: -10,
  MAX_ANGLE: 85,
  MIN_POWER: 5,
  MAX_POWER: 100,
  DEFAULT_ANGLE: 45,
  DEFAULT_POWER: 60,
  PREVIEW_LENGTH: 210,
  PREVIEW_DOTS: 12,
};

export const TIMING = {
  TURN_MS: 25_000,
  OFFLINE_TURN_MS: 8_000,
  OFFLINE_REPEAT_TURN_MS: 2_000,
  SHOP_MS: 20_000,
  ROUND_INTRO_MS: 2_600,
  ROUND_END_MS: 4_200,
  SHOT_SETTLE_MS: 900,
  HOST_GRACE_MS: 15_000,
  LOBBY_SEAT_MS: 5 * 60_000,
  FORFEIT_MS: 2 * 60_000,
  ROOM_TTL_MS: 24 * 60 * 60_000,
  AIM_EMIT_MS: 100,
  AIM_SETTLE_MS: 220,
};

export const ROOM = {
  CODE_ALPHABET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  CODE_LENGTH: 4,
  MAX_PLAYERS: 9,
  NAME_MAX: 14,
  ROUND_TARGETS: [1, 2, 3, 4, 5],
  DEFAULT_ROUND_TARGET: 3,
};

export const MODES = {
  ffa: { id: 'ffa', name: 'Free-for-All', blurb: 'Every raft for itself. Pick a target each turn.' },
  clash: { id: 'clash', name: 'Team Clash', blurb: 'Two squad rafts. Everyone upgrades their own deck.' },
};

export const ECONOMY = {
  CASH_PER_DAMAGE: 1,
  OVERBOARD: 75,
  KNOCKOUT: 40,
  ROUND_WIN: 150,
  ROUND_PAY: 125,
  TIER_COST: [0, 200, 350, 500],
  MAX_AMMO: 5,
};
