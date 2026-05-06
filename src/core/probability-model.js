import { clamp, getBoardDistance, getPrizeDistance } from "./prize-rules.js";

export function createInitialMachineState() {
  return {
    round: 0,
    strengthDrift: 0,
    fatigue: 0,
    lossStreak: 0,
  };
}

export function createRoundContext({
  targetPrize,
  prizes,
  closePosition,
  playArea,
  exitPosition,
  config,
  machineState,
  random = Math.random,
}) {
  if (!targetPrize) {
    return createEmptyContext(closePosition);
  }

  const aimQuality = getAimQuality(closePosition, targetPrize);
  const machineStrength = getEffectiveMachineStrength(machineState, config);
  const nearbyPrizeCount = countNearbyPrizes(prizes, targetPrize);
  const gripStability = getGripStability({
    targetPrize,
    aimQuality,
    machineStrength,
    nearbyPrizeCount,
    config,
    random,
  });
  const catchChance = getCatchChance({
    targetPrize,
    aimQuality,
    machineStrength,
    config,
  });
  const distanceFactor = getDistanceFactor(closePosition, playArea, exitPosition);
  const liftDropChance = getLiftDropChance({
    targetPrize,
    aimQuality,
    gripStability,
    config,
  });
  const carryDropChance = getCarryDropChance({
    targetPrize,
    aimQuality,
    gripStability,
    distanceFactor,
    swayMagnitude: config.carry.defaultSwayMagnitude,
    config,
  });
  const catchRoll = random();
  const caught = aimQuality > 0 && catchRoll <= catchChance;
  const missImpact = getMissImpact({
    targetPrize,
    prizes,
    closePosition,
    aimQuality,
    gripStability,
    caught,
    config,
  });

  return {
    targetPrize,
    targetKind: targetPrize.kind,
    closePosition,
    aimQuality,
    gripStability,
    machineStrength,
    nearbyPrizeCount,
    catchChance,
    liftDropChance,
    carryDropChance,
    distanceFactor,
    catchRoll,
    caught,
    missImpact,
    config,
    outcome: caught ? "caught" : "miss",
    transportProgress: 0,
  };
}

export function resolveLiftDrop(context, { random = Math.random } = {}) {
  if (!context?.caught) return false;
  context.liftDropRoll = random();
  context.liftDropped = context.liftDropRoll <= context.liftDropChance;
  if (context.liftDropped) {
    context.outcome = "lift_drop";
    context.transportProgress = 0.32;
  }
  return context.liftDropped;
}

export function resolveCarryDrop(context, { random = Math.random, swayMagnitude } = {}) {
  if (!context?.caught || context.liftDropped) return false;

  context.carryDropChance = getCarryDropChance({
    targetPrize: context.targetPrize,
    aimQuality: context.aimQuality,
    gripStability: context.gripStability,
    distanceFactor: context.distanceFactor,
    swayMagnitude,
    config: context.config ?? null,
  });
  context.carryDropRoll = random();
  context.carryDropped = context.carryDropRoll <= context.carryDropChance;
  if (context.carryDropped) {
    context.outcome = "carry_drop";
    context.transportProgress = 0.72;
  }
  return context.carryDropped;
}

export function completeRoundContext(context, outcome) {
  if (!context) return null;
  context.outcome = outcome;
  if (outcome === "win") context.transportProgress = 1;
  if (outcome === "miss") context.transportProgress = 0;
  return context;
}

export function updateMachineStateAfterRound(machineState, outcome, config, random = Math.random) {
  const stateConfig = config.machineState;
  const nextDrift = machineState.strengthDrift * 0.72 + (random() - 0.5) * 0.012;
  const nextFatigue = machineState.fatigue * stateConfig.fatigueDecay + (outcome === "win" ? 0.015 : 0.008);

  return {
    round: machineState.round + 1,
    strengthDrift: clamp(nextDrift, -stateConfig.maxStrengthDrift, stateConfig.maxStrengthDrift),
    fatigue: clamp(nextFatigue, 0, stateConfig.maxFatigue),
    lossStreak: outcome === "win" ? 0 : machineState.lossStreak + 1,
  };
}

function getAimQuality(closePosition, prize) {
  const distance = getPrizeDistance(closePosition, prize);
  return clamp(1 - distance / prize.catchRadius, 0, 1);
}

function getEffectiveMachineStrength(machineState, config) {
  const stateConfig = config.machineState;
  const lossBonus = clamp(
    machineState.lossStreak * stateConfig.lossStreakBonus,
    0,
    stateConfig.maxLossStreakBonus,
  );
  return clamp(config.machineStrength + machineState.strengthDrift - machineState.fatigue + lossBonus, 0, 1);
}

function getGripStability({ targetPrize, aimQuality, machineStrength, nearbyPrizeCount, config, random }) {
  const gripConfig = config.grip;
  const catchRadius = targetPrize.catchRadius ?? 5;
  const sizeBonus = clamp((catchRadius - 5) / 3, 0, 1) * gripConfig.sizeWeight;
  const layerPenalty = (targetPrize.stackLayer ?? 0) * gripConfig.layerPenalty;
  const weightPenalty = Math.max(0, (targetPrize.weightClass ?? 1) - 1) * gripConfig.weightPenalty;
  const slipPenalty = (targetPrize.slipperiness ?? 0) * gripConfig.slipperinessPenalty;
  const crowdingPenalty = clamp(
    nearbyPrizeCount * gripConfig.crowdingPenalty,
    0,
    gripConfig.maxCrowdingPenalty,
  );
  const noise = (random() * 2 - 1) * config.machineVariance;

  return clamp(
    machineStrength
      + smoothstep(0.25, 1, aimQuality) * gripConfig.aimWeight
      + sizeBonus
      + noise
      - layerPenalty
      - weightPenalty
      - slipPenalty
      - crowdingPenalty,
    0,
    1,
  );
}

function getCatchChance({ targetPrize, aimQuality, machineStrength, config }) {
  if (aimQuality <= 0) return 0;

  const stackLayerPenalty = (targetPrize.stackLayer ?? 0) * config.stackCatchPenalty;
  return clamp(
    config.minCatchChance
      + Math.pow(aimQuality, config.aimCurve) * config.catchQualityWeight
      + (targetPrize.shapeStability ?? 0) * config.shapeWeight
      + machineStrength * config.strengthWeight
      - (targetPrize.slipperiness ?? 0) * config.slipperinessCatchPenalty
      - stackLayerPenalty,
    0,
    config.maxCatchChance,
  );
}

function getLiftDropChance({ targetPrize, aimQuality, gripStability, config }) {
  const liftConfig = config.lift;
  return clamp(
    liftConfig.baseDrop
      + (1 - gripStability) * liftConfig.stabilityWeight
      + (targetPrize.slipperiness ?? 0) * liftConfig.slipperinessWeight
      + (targetPrize.stackLayer ?? 0) * liftConfig.layerWeight
      - aimQuality * liftConfig.aimProtection,
    liftConfig.minDrop,
    liftConfig.maxDrop,
  );
}

function getCarryDropChance({ targetPrize, aimQuality, gripStability, distanceFactor, swayMagnitude, config }) {
  const carryConfig = config?.carry ?? {
    baseDrop: 0.08,
    distanceWeight: 0.32,
    stabilityWeight: 0.38,
    weightWeight: 0.08,
    swayWeight: 0.18,
    aimProtection: 0.08,
    minDrop: 0.02,
    maxDrop: 0.78,
    defaultSwayMagnitude: 0.48,
  };
  const weightRisk = Math.max(0, (targetPrize.weightClass ?? 1) - 1) * carryConfig.weightWeight;
  const swayRisk = (swayMagnitude ?? carryConfig.defaultSwayMagnitude) * carryConfig.swayWeight;

  return clamp(
    carryConfig.baseDrop
      + distanceFactor * carryConfig.distanceWeight
      + (1 - gripStability) * carryConfig.stabilityWeight
      + weightRisk
      + swayRisk
      - aimQuality * carryConfig.aimProtection,
    carryConfig.minDrop,
    carryConfig.maxDrop,
  );
}

function getDistanceFactor(position, playArea, exitPosition) {
  const boardDiagonal = Math.hypot(playArea.maxX - playArea.minX, playArea.maxY - playArea.minY);
  return clamp(getBoardDistance(position, exitPosition) / boardDiagonal, 0, 1);
}

function getMissImpact({ targetPrize, prizes, closePosition, aimQuality, gripStability, caught, config }) {
  const feedbackConfig = config?.missFeedback;
  if (!feedbackConfig || caught || aimQuality < feedbackConfig.minAimQuality) {
    return null;
  }

  const direction = normalizeBoardVector({
    x: targetPrize.position.x - closePosition.x,
    y: targetPrize.position.y - closePosition.y,
  });
  const edgeBias = 1 - Math.abs(aimQuality - 0.38) / 0.38;
  const intensity = clamp(
    0.26 + aimQuality * 0.48 + Math.max(0, 1 - gripStability) * 0.22 + Math.max(0, edgeBias) * 0.18,
    0.18,
    1,
  );
  const impulse = intensity * feedbackConfig.maxTargetImpulse;
  const neighborImpacts = getNeighborImpacts({
    prizes,
    targetPrize,
    direction,
    intensity,
    feedbackConfig,
  });

  return {
    type: "bump",
    targetPrizeId: targetPrize.id,
    aimQuality,
    intensity,
    direction,
    impulse,
    neighborImpacts,
  };
}

function getNeighborImpacts({ prizes, targetPrize, direction, intensity, feedbackConfig }) {
  return prizes
    .filter((prize) => prize.id !== targetPrize.id && !prize.caught)
    .map((prize) => ({
      prize,
      distance: getPrizeDistance(targetPrize.position, prize),
    }))
    .filter(({ distance }) => distance <= feedbackConfig.neighborRadius)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, feedbackConfig.neighborLimit)
    .map(({ prize, distance }) => {
      const falloff = clamp(1 - distance / feedbackConfig.neighborRadius, 0, 1);
      const neighborDirection = normalizeBoardVector({
        x: prize.position.x - targetPrize.position.x + direction.x * 0.35,
        y: prize.position.y - targetPrize.position.y + direction.y * 0.35,
      });
      return {
        prizeId: prize.id,
        intensity: intensity * falloff * feedbackConfig.neighborImpulseRatio,
        direction: neighborDirection,
        impulse: intensity * falloff * feedbackConfig.maxTargetImpulse * feedbackConfig.neighborImpulseRatio,
      };
    });
}

function countNearbyPrizes(prizes, targetPrize) {
  const radius = targetPrize.catchRadius * 1.65;
  return prizes.filter((prize) => {
    if (prize.id === targetPrize.id || prize.caught) return false;
    return getPrizeDistance(targetPrize.position, prize) <= radius;
  }).length;
}

function createEmptyContext(closePosition) {
  return {
    targetPrize: null,
    closePosition,
    aimQuality: 0,
    gripStability: 0,
    catchChance: 0,
    liftDropChance: 0,
    carryDropChance: 0,
    distanceFactor: 0,
    caught: false,
    missImpact: null,
    outcome: "miss",
    transportProgress: 0,
  };
}

function normalizeBoardVector(vector) {
  const length = Math.hypot(vector.x, vector.y);
  if (length < 0.0001) {
    return { x: 1, y: 0 };
  }
  return {
    x: vector.x / length,
    y: vector.y / length,
  };
}

function smoothstep(edge0, edge1, value) {
  const x = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return x * x * (3 - 2 * x);
}
