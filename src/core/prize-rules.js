export function createPrizePool({ count, prizeTypes, playArea, stackLayers = 1, randomSeed = 20260503 }) {
  const random = seededRandom(randomSeed);
  const baseCount = Math.ceil(count / stackLayers);
  const columns = Math.ceil(Math.sqrt(baseCount * 1.32));
  const rows = Math.ceil(baseCount / columns);
  const width = playArea.maxX - playArea.minX;
  const height = playArea.maxY - playArea.minY;
  const cellWidth = width / columns;
  const cellHeight = height / rows;
  const supportRadius = Math.max(cellWidth, cellHeight) * 1.05;
  const prizes = [];

  for (let index = 0; index < count; index += 1) {
    const type = prizeTypes[index % prizeTypes.length];
    const baseIndex = index % baseCount;
    const stackLayer = Math.floor(index / baseCount);
    const col = baseIndex % columns;
    const row = Math.floor(baseIndex / columns);
    const layerOffset = getLayerOffset(stackLayer);
    const serpentine = row % 2 === 0 ? 0 : cellWidth * 0.32;
    const proposed = {
      x: playArea.minX + (col + 0.5) * cellWidth + serpentine + layerOffset.x + (random() - 0.5) * cellWidth * 0.58,
      y: playArea.minY + (row + 0.5) * cellHeight + layerOffset.y + (random() - 0.5) * cellHeight * 0.58,
    };
    const pilePlacement = getPilePlacement({
      stackLayer,
      proposed,
      placedPrizes: prizes,
      playArea,
      supportRadius,
      random,
    });

    prizes.push({
      ...type,
      id: `${type.kind}-${index + 1}`,
      catchRadius: 4.2 + type.size * 2.2,
      stackLayer,
      compression: pilePlacement.compression,
      pileHeight: pilePlacement.pileHeight,
      supportIds: pilePlacement.supportIds,
      restingTilt: pilePlacement.restingTilt,
      floatAmount: pilePlacement.floatAmount,
      position: pilePlacement.position,
      caught: false,
    });
  }

  return prizes;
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

function getPilePlacement({ stackLayer, proposed, placedPrizes, playArea, supportRadius, random }) {
  if (stackLayer <= 0 || !placedPrizes.length) {
    return {
      position: clampPosition(proposed, playArea),
      compression: random() * 0.035,
      pileHeight: 0,
      supportIds: [],
      restingTilt: getRestingTilt({ random, intensity: 0.55 }),
      floatAmount: 0.016,
    };
  }

  const lowerPrizes = placedPrizes.filter((prize) => (prize.stackLayer ?? 0) < stackLayer);
  const rankedSupports = lowerPrizes
    .map((prize) => ({
      prize,
      distance: getBoardDistance(proposed, prize.position),
    }))
    .sort((a, b) => a.distance - b.distance);
  const nearbySupports = rankedSupports.filter(({ distance }) => distance <= supportRadius);
  const supports = (nearbySupports.length ? nearbySupports : rankedSupports).slice(0, 1 + Math.floor(random() * 3));
  const supportCenter = getSupportCenter(supports);
  const supportHeight = getSupportHeight(supports);
  const settleSide = random() > 0.5 ? 1 : -1;
  const settleAngle = random() * Math.PI * 2;
  const settleRadius = supportRadius * (0.08 + random() * 0.1);
  const position = clampPosition({
    x: supportCenter.x + Math.cos(settleAngle) * settleRadius * settleSide,
    y: supportCenter.y + Math.sin(settleAngle) * settleRadius,
  }, playArea);
  const compression = 0.08 + random() * 0.1 + Math.min(stackLayer, 3) * 0.015;
  const pileHeight = supportHeight + 0.56 + random() * 0.1 - compression * 0.22;

  return {
    position,
    compression,
    pileHeight,
    supportIds: supports.map(({ prize }) => prize.id),
    restingTilt: getRestingTilt({
      random,
      intensity: 1,
      direction: {
        x: position.x - supportCenter.x,
        y: position.y - supportCenter.y,
      },
    }),
    floatAmount: 0.006,
  };
}

function getSupportCenter(supports) {
  if (!supports.length) return { x: 50, y: 50 };
  const totalWeight = supports.reduce((sum, item) => sum + 1 / Math.max(item.distance, 1), 0);
  return supports.reduce((center, item) => {
    const weight = (1 / Math.max(item.distance, 1)) / totalWeight;
    center.x += item.prize.position.x * weight;
    center.y += item.prize.position.y * weight;
    return center;
  }, { x: 0, y: 0 });
}

function getSupportHeight(supports) {
  if (!supports.length) return 0;
  return supports.reduce((sum, item) => sum + (item.prize.pileHeight ?? item.prize.stackLayer ?? 0), 0) / supports.length;
}

function getRestingTilt({ random, intensity, direction = null }) {
  const length = direction ? Math.hypot(direction.x, direction.y) : 0;
  const normalized = length > 0.001
    ? { x: direction.x / length, y: direction.y / length }
    : { x: random() * 2 - 1, y: random() * 2 - 1 };
  return {
    x: clamp(normalized.y * 0.18 * intensity + (random() - 0.5) * 0.08, -0.24, 0.24),
    y: (random() - 0.5) * 0.36,
    z: clamp(-normalized.x * 0.18 * intensity + (random() - 0.5) * 0.08, -0.24, 0.24),
  };
}

function clampPosition(position, playArea) {
  return {
    x: clamp(position.x, playArea.minX, playArea.maxX),
    y: clamp(position.y, playArea.minY, playArea.maxY),
  };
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
