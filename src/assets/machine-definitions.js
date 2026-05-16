export const cabinetDefinition = {
  width: 8.4,
  depth: 6.2,
  height: 6.6,
  floorY: -2.15,
  boardMapping: {
    xHalfRatio: 0.46,
    zHalfRatio: 0.43,
  },
};

export const clawDefinition = {
  anchorY: 4.18,
  homeY: 2.75,
  dropY: -0.75,
  cableRadiusTop: 0.045,
  cableRadiusBottom: 0.052,
  carriageWidth: 1.05,
  carriageHeight: 0.5,
  carriageDepth: 0.72,
  openSpread: -0.62,
  closedSpread: 0.16,
  heldSpread: 0.08,
  fingerYawSplay: 0,
  contactMarkRadius: 0.095,
  contactMarkOpacity: 0.88,
  contactPointMaxOffset: 0.3,
  liftPrizeOffsetY: 0.62,
  carryPrizeOffsetY: 0.68,
  heldPrizeSway: 0.028,
  gripTetherRadius: 0.032,
  gripTetherClawY: -1.02,
  gripTetherRadiusFromCenter: 0.22,
  gripTetherMinLength: 0.04,
};

export const exitDefinition = {
  xRatio: -0.35,
  zRatio: 0.36,
  dropYOffset: 0.18,
};

export const physicsTuning = {
  clawSpringStiffness: 26,
  clawSpringDamping: 6.4,
  dropGravity: 9.8,
  dropBounce: 0.28,
  dropImpactRadius: 1.35,
  dropImpactLimit: 5,
  dropImpactStrength: 0.36,
  dropImpactBoardImpulse: 2.8,
};

export const softPileDefinition = {
  layerHeight: 0.36,
  maxCompression: 0.18,
  overlapRatio: 0.68,
  prizeVisualScale: 0.78,
  outlineScale: 1.045,
  longOutlineScale: 1.058,
  contactShadowOpacity: 0.4,
  longContactShadowOpacity: 0.46,
  layerBoardOffsets: [
    { x: 0, y: 0 },
    { x: 2.4, y: -1.8 },
    { x: -2.1, y: 2.2 },
  ],
};
