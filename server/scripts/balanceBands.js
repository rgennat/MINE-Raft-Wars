// Pass/fail limits for `npm run test:balance`. These were fixed before any
// weapon or raft was tuned: change game values to meet them, not the reverse.

export const BANDS = {
  // (a) Standard Raft, Tennis Balls only.
  standard: {
    pairWinRate: [0.45, 0.55],
    firstMoverWinRate: [0.4, 0.6],
  },

  // (b) All 18 signature weapons, averaged over every raft design.
  weapons: {
    damagePerShot: [14, 32],
    knockoffChance: [0.03, 0.22],
    // Impact = HP removed per shot, counting an overboard as all the HP it took.
    impactVsMean: 0.15,
    // Best-to-worst share of the 18 across the four raft tiers.
    impactVsMeanPerTier: 0.3,
  },

  // Utility weapons must hit softer than kinetic/explosive ones.
  scaling: {
    maxUtilityVsMinPower: 0.75,
    meanUtilityVsMeanPower: 0.55,
  },

  // (c) Tier 1-3 raft designs, hit by all 20 weapons.
  rafts: {
    impactVsTierMean: 0.08,
    knockoffVsTierMean: 0.03,
    impactAcrossTiers: 0.2,
    knockoffAcrossTiers: 0.05,
    // Tower crew against deck crew when each is lobbed at on purpose.
    towerVsDeckExposure: [0.6, 1.6],
  },

  // Full matches with each theme's own two signature weapons, equal tiers.
  kits: {
    themeWinRate: [0.45, 0.55],
    pairWinRate: [0.38, 0.62],
  },
};
