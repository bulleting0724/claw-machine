import {
  EXIT_BOARD_POSITION,
  MOVE_STEP,
  PLAY_AREA,
  PLAY_COST,
  PROBABILITY_CONFIG,
  PRIZE_COUNT,
  PRIZE_STACK_LAYERS,
  REWARD_CONFIG,
} from "./game-config.js";
import { collectionGoals } from "./collection-goals.js";
import { createPrizePool } from "./prize-rules.js";
import { prizeTypes } from "../assets/prize-definitions.js";
import {
  cabinetDefinition,
  clawDefinition,
  exitDefinition,
  physicsTuning,
  softPileDefinition,
} from "../assets/machine-definitions.js";

export const ENGINE_CONTRACT_VERSION = "unity-physics-migration.v1";

export function createUnityBridgeConfig() {
  const prizes = createPrizePool({
    count: PRIZE_COUNT,
    prizeTypes,
    playArea: PLAY_AREA,
    stackLayers: PRIZE_STACK_LAYERS,
  });

  return {
    schemaVersion: ENGINE_CONTRACT_VERSION,
    generatedFor: "unity-physics-prototype",
    gameplay: {
      playCost: PLAY_COST,
      prizeCount: PRIZE_COUNT,
      prizeStackLayers: PRIZE_STACK_LAYERS,
      moveStep: MOVE_STEP,
      playArea: PLAY_AREA,
      exitBoardPosition: EXIT_BOARD_POSITION,
    },
    probability: clonePlain(PROBABILITY_CONFIG),
    reward: clonePlain(REWARD_CONFIG),
    machine: {
      cabinet: clonePlain(cabinetDefinition),
      claw: clonePlain(clawDefinition),
      exit: clonePlain(exitDefinition),
      physics: clonePlain(physicsTuning),
      softPile: clonePlain(softPileDefinition),
    },
    prizeTypes: prizeTypes.map(toUnityPrizeType),
    initialPrizes: prizes.map(toUnityPrizeInstance),
    collectionGoals: collectionGoals.map((goal) => ({
      id: goal.id,
      titleKey: goal.titleKey,
      requiredPrizeKinds: [...goal.requiredPrizeKinds],
      physicalRewardKey: goal.physicalRewardKey,
    })),
  };
}

export function createGrabResultExamples() {
  return {
    schemaVersion: ENGINE_CONTRACT_VERSION,
    examples: [
      {
        name: "successful-grab",
        result: {
          success: true,
          prizeId: "classic-capybara-1",
          prizeKind: "classic-capybara",
          closePosition: { x: 42.5, y: 55.2 },
          contactPoints: [
            { x: 42.1, y: 55.0, z: 1.12, part: "left-claw-tip" },
            { x: 42.7, y: 54.8, z: 1.08, part: "right-claw-tip" },
            { x: 42.4, y: 55.5, z: 1.16, part: "rear-claw-tip" },
          ],
          gripQuality: 0.78,
          aimQuality: 0.86,
          dropped: false,
          dropStage: null,
          dropPosition: null,
          impactedPrizes: [],
          finalPrizeStates: [
            {
              prizeId: "classic-capybara-1",
              boardPosition: { x: 4, y: 92 },
              caught: true,
              restingTilt: { x: 0, y: 0.12, z: 0 },
            },
          ],
        },
      },
      {
        name: "lift-drop",
        result: {
          success: false,
          prizeId: "sleepy-capybara-2",
          prizeKind: "sleepy-capybara",
          closePosition: { x: 47.8, y: 61.1 },
          contactPoints: [
            { x: 47.5, y: 60.8, z: 0.92, part: "left-claw-tip" },
            { x: 48.1, y: 61.0, z: 0.9, part: "right-claw-tip" },
          ],
          gripQuality: 0.42,
          aimQuality: 0.64,
          dropped: true,
          dropStage: "lift",
          dropPosition: { x: 48.6, y: 61.7 },
          impactedPrizes: [
            { prizeId: "green-bag-capybara-3", boardPosition: { x: 50.1, y: 62.4 }, impulse: 0.38 },
          ],
          finalPrizeStates: [
            {
              prizeId: "sleepy-capybara-2",
              boardPosition: { x: 48.6, y: 61.7 },
              caught: false,
              restingTilt: { x: 0.08, y: -0.16, z: 0.11 },
            },
          ],
        },
      },
      {
        name: "carry-drop",
        result: {
          success: false,
          prizeId: "green-bag-capybara-3",
          prizeKind: "green-bag-capybara",
          closePosition: { x: 72.2, y: 34.6 },
          contactPoints: [
            { x: 71.9, y: 34.4, z: 1.2, part: "left-claw-tip" },
            { x: 72.4, y: 34.9, z: 1.15, part: "right-claw-tip" },
          ],
          gripQuality: 0.51,
          aimQuality: 0.73,
          dropped: true,
          dropStage: "carry",
          dropPosition: { x: 38.5, y: 75.4 },
          impactedPrizes: [
            { prizeId: "golden-capybara-4", boardPosition: { x: 39.2, y: 76.1 }, impulse: 0.62 },
            { prizeId: "classic-capybara-5", boardPosition: { x: 37.4, y: 74.6 }, impulse: 0.34 },
          ],
          finalPrizeStates: [
            {
              prizeId: "green-bag-capybara-3",
              boardPosition: { x: 38.5, y: 75.4 },
              caught: false,
              restingTilt: { x: -0.18, y: 0.22, z: 0.09 },
            },
          ],
        },
      },
      {
        name: "miss-with-impact",
        result: {
          success: false,
          prizeId: null,
          prizeKind: null,
          closePosition: { x: 63.2, y: 45.7 },
          contactPoints: [],
          gripQuality: 0.16,
          aimQuality: 0.31,
          dropped: false,
          dropStage: null,
          dropPosition: null,
          impactedPrizes: [
            { prizeId: "sleepy-capybara-6", boardPosition: { x: 64.1, y: 46.8 }, impulse: 0.44 },
            { prizeId: "classic-capybara-7", boardPosition: { x: 65.4, y: 45.2 }, impulse: 0.18 },
          ],
          finalPrizeStates: [],
        },
      },
    ],
  };
}

export function validateUnityBridgeConfig(config) {
  const errors = [];
  requireObject(config, "config", errors);
  requireEqual(config.schemaVersion, ENGINE_CONTRACT_VERSION, "schemaVersion", errors);
  requireObject(config.gameplay?.playArea, "gameplay.playArea", errors);
  requireObject(config.machine?.cabinet, "machine.cabinet", errors);
  requireObject(config.machine?.claw, "machine.claw", errors);
  requireArray(config.prizeTypes, "prizeTypes", errors);
  requireArray(config.initialPrizes, "initialPrizes", errors);
  requireArray(config.collectionGoals, "collectionGoals", errors);

  config.prizeTypes?.forEach((type, index) => {
    const path = `prizeTypes[${index}]`;
    [
      "kind",
      "visualType",
      "shape",
      "size",
      "weightClass",
      "slipperiness",
      "shapeStability",
      "collectionSet",
      "collectionGoalId",
    ].forEach((key) => requireValue(type[key], `${path}.${key}`, errors));
  });

  config.initialPrizes?.forEach((prize, index) => {
    const path = `initialPrizes[${index}]`;
    ["id", "kind", "catchRadius", "stackLayer", "position"].forEach((key) => {
      requireValue(prize[key], `${path}.${key}`, errors);
    });
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}

function toUnityPrizeType(type) {
  return {
    kind: type.kind,
    visualType: type.visualType,
    shape: type.shape,
    material: type.material,
    color: type.color,
    size: type.size,
    weightClass: type.weightClass,
    slipperiness: type.slipperiness,
    shapeStability: type.shapeStability,
    displayType: type.displayType,
    collectionSet: type.collectionSet,
    collectionGoalId: type.collectionGoalId,
    pointValue: type.pointValue,
    duplicatePointValue: type.duplicatePointValue,
    accessory: type.accessory ?? null,
    referenceImage: type.referenceImage ?? null,
  };
}

function toUnityPrizeInstance(prize) {
  return {
    id: prize.id,
    kind: prize.kind,
    visualType: prize.visualType,
    shape: prize.shape,
    size: prize.size,
    weightClass: prize.weightClass,
    slipperiness: prize.slipperiness,
    shapeStability: prize.shapeStability,
    catchRadius: prize.catchRadius,
    stackLayer: prize.stackLayer,
    compression: prize.compression,
    pileHeight: prize.pileHeight,
    supportIds: [...(prize.supportIds ?? [])],
    restingTilt: clonePlain(prize.restingTilt),
    floatAmount: prize.floatAmount,
    position: clonePlain(prize.position),
    caught: Boolean(prize.caught),
  };
}

function clonePlain(value) {
  return JSON.parse(JSON.stringify(value));
}

function requireObject(value, path, errors) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    errors.push(`${path} must be an object`);
  }
}

function requireArray(value, path, errors) {
  if (!Array.isArray(value)) {
    errors.push(`${path} must be an array`);
  }
}

function requireEqual(value, expected, path, errors) {
  if (value !== expected) {
    errors.push(`${path} must be ${expected}`);
  }
}

function requireValue(value, path, errors) {
  if (value === undefined || value === null || value === "") {
    errors.push(`${path} is required`);
  }
}
