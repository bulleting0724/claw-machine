export function createPrizePool({ count, prizeTypes, playArea, stackLayers = 1, randomSeed = 20260503 }) {
  const random = seededRandom(randomSeed);
  const baseCount = Math.ceil(count / stackLayers);
  const columns = Math.ceil(Math.sqrt(baseCount * 1.32));
  const rows = Math.ceil(baseCount / columns);
  const width = playArea.maxX - playArea.minX;
  const height = playArea.maxY - playArea.minY;
  const cellWidth = width / columns;
  const cellHeight = height / rows;

  return Array.from({ length: count }, (_, index) => {
    const type = prizeTypes[index % prizeTypes.length];
    const baseIndex = index % baseCount;
    const stackLayer = Math.floor(index / baseCount);
    const col = baseIndex % columns;
    const row = Math.floor(baseIndex / columns);
    const layerOffset = getLayerOffset(stackLayer);
    const serpentine = row % 2 === 0 ? 0 : cellWidth * 0.32;
    const x = playArea.minX + (col + 0.5) * cellWidth + serpentine + layerOffset.x + (random() - 0.5) * cellWidth * 0.58;
    const y = playArea.minY + (row + 0.5) * cellHeight + layerOffset.y + (random() - 0.5) * cellHeight * 0.58;

    return {
      ...type,
      id: `${type.kind}-${index + 1}`,
      catchRadius: 4.2 + type.size * 2.2,
      stackLayer,
      compression: stackLayer === 0 ? 0 : 0.08 + random() * 0.1,
      position: {
        x: clamp(x, playArea.minX, playArea.maxX),
        y: clamp(y, playArea.minY, playArea.maxY),
      },
      caught: false,
    };
  });
}

function getLayerOffset(layer) {
  const offsets = [
    { x: 0, y: 0 },
    { x: 2.4, y: -1.8 },
    { x: -2.1, y: 2.2 },
    { x: 1.2, y: 1.6 },
  ];
  return offsets[layer % offsets.length];
}

export function getNearestAvailablePrize(prizes, position) {
  const nearest = prizes
    .filter((prize) => !prize.caught)
    .reduce((nearestPrize, prize) => {
      const distance = getPrizeDistance(position, prize);
      const layerBias = (prize.stackLayer ?? 0) * 0.9;
      const score = distance - layerBias;
      return !nearestPrize || score < nearestPrize.score ? { prize, distance, score } : nearestPrize;
    }, null);

  return nearest?.prize ?? null;
}

export function getPrizeDistance(position, prize) {
  return Math.hypot(position.x - prize.position.x, position.y - prize.position.y);
}

export function getBoardDistance(position, target) {
  return Math.hypot(position.x - target.x, position.y - target.y);
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}
