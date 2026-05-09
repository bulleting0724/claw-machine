export const PLAY_COST = 3;
export const PRIZE_COUNT = 72;
export const PRIZE_STACK_LAYERS = 3;
export const MOVE_STEP = 2;

export const PROBABILITY_CONFIG = {
  machineStrength: 0.42,
  machineVariance: 0.045,
  minCatchChance: 0.02,
  maxCatchChance: 0.96,
  aimCurve: 1.65,
  catchQualityWeight: 0.72,
  shapeWeight: 0.12,
  strengthWeight: 0.18,
  slipperinessCatchPenalty: 0.12,
  stackCatchPenalty: 0.025,
  grip: {
    aimWeight: 0.34,
    sizeWeight: 0.1,
    layerPenalty: 0.06,
    weightPenalty: 0.14,
    slipperinessPenalty: 0.16,
    crowdingPenalty: 0.018,
    maxCrowdingPenalty: 0.12,
  },
  lift: {
    baseDrop: 0.06,
    stabilityWeight: 0.42,
    slipperinessWeight: 0.14,
    layerWeight: 0.04,
    aimProtection: 0.12,
    minDrop: 0.02,
    maxDrop: 0.62,
  },
  carry: {
    baseDrop: 0.08,
    distanceWeight: 0.32,
    stabilityWeight: 0.38,
    weightWeight: 0.08,
    swayWeight: 0.18,
    aimProtection: 0.08,
    minDrop: 0.02,
    maxDrop: 0.78,
    defaultSwayMagnitude: 0.48,
  },
  machineState: {
    maxStrengthDrift: 0.03,
    maxFatigue: 0.08,
    fatigueDecay: 0.65,
    lossStreakBonus: 0.015,
    maxLossStreakBonus: 0.08,
  },
  missFeedback: {
    minAimQuality: 0.08,
    maxTargetImpulse: 2.2,
    neighborRadius: 12,
    neighborLimit: 3,
    neighborImpulseRatio: 0.42,
  },
};

export const REWARD_CONFIG = {
  playCost: PLAY_COST,
  points: {
    noAim: 0,
    nearMissMinAimQuality: 0.42,
    nearMissBase: 2,
    liftBase: 3,
    carryBase: 4,
    aimBonus: 4,
    gripBonus: 6,
    distanceBonus: 5,
  },
  collection: {
    duplicateMode: "points",
    showGoalProgressOnWin: true,
  },
  economy: {
    pointsConvertToCoins: true,
    requireCoinsForRound: true,
    rechargeWhenBelowCost: true,
  },
  liftDropProgress: 0.32,
  carryDropProgress: 0.72,
};

export const PLAY_AREA = {
  minX: 4,
  maxX: 96,
  minY: 8,
  maxY: 92,
};

export const EXIT_BOARD_POSITION = {
  x: PLAY_AREA.minX,
  y: PLAY_AREA.maxY,
};
