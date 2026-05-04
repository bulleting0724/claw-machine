export const PLAY_COST = 3;
export const PRIZE_COUNT = 72;
export const PRIZE_STACK_LAYERS = 3;
export const MOVE_STEP = 2;

export const GAME_CONFIG = {
  catchProbability: 0.82,
  liftDropProbability: 0.12,
  carryDropProbability: 0.45,
  carryDistanceDropFactor: 0.32,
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
