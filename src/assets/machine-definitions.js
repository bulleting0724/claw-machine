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
  contactMarkRadius: 0.075,
  contactMarkOpacity: 0.82,
  contactPointMaxOffset: 0.26,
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
};

export const softPileDefinition = {
  layerHeight: 0.36,
  maxCompression: 0.18,
  overlapRatio: 0.68,
  prizeVisualScale: 0.78,
  outlineScale: 1.045,
  contactShadowOpacity: 0.4,
  layerBoardOffsets: [
    { x: 0, y: 0 },
    { x: 2.4, y: -1.8 },
    { x: -2.1, y: 2.2 },
  ],
};
