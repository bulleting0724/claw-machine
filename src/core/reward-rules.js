export function calculateRoundReward({ outcome, context, prize, collection, collectionGoals = [], config }) {
  const events = [];

  if (outcome === "win" && prize) {
    const previousCount = getCollectionCount(collection, prize.kind);
    const isDuplicate = previousCount > 0;
    const points = isDuplicate
      ? prize.duplicatePointValue ?? prize.duplicateValue ?? 0
      : prize.pointValue ?? prize.ticketValue ?? 0;
    const collectionDelta = getCollectionDelta({
      prize,
      collection,
      collectionGoals,
      duplicate: isDuplicate,
    });

    events.push({
      type: isDuplicate ? "duplicate_prize" : "new_prize",
      points,
      reasonKey: isDuplicate ? "reward.reason.duplicatePrize" : "reward.reason.newPrize",
      source: {
        prizeKind: prize.kind,
        collectionSet: prize.collectionSet ?? null,
      },
    });

    return createReward({
      points,
      events,
      prizeAdded: !isDuplicate,
      duplicateConverted: isDuplicate,
      collectionDelta,
      feedbackKey: isDuplicate ? "status.winDuplicate" : "status.win",
      presentationMode: "win_modal",
    });
  }

  if (outcome === "lift_drop") {
    const points = getDropPoints(context, config, config.liftDropProgress, "lift");
    events.push({
      type: "lift",
      points,
      reasonKey: "reward.reason.lift",
      source: {
        gripStability: context?.gripStability ?? 0,
        transportProgress: config.liftDropProgress,
      },
    });

    return createReward({
      points,
      events,
      feedbackKey: "status.liftDrop",
    });
  }

  if (outcome === "carry_drop") {
    const points = getDropPoints(context, config, config.carryDropProgress, "carry");
    const feedbackKey = context?.distanceFactor > 0.55 ? "status.carryDropFar" : "status.carryDropSway";
    events.push({
      type: "carry_distance",
      points,
      reasonKey: "reward.reason.carryDistance",
      source: {
        gripStability: context?.gripStability ?? 0,
        distanceFactor: context?.distanceFactor ?? 0,
        transportProgress: config.carryDropProgress,
      },
    });

    return createReward({
      points,
      events,
      feedbackKey,
    });
  }

  const aimQuality = context?.aimQuality ?? 0;
  const nearMissMinAimQuality = config.points.nearMissMinAimQuality ?? 0.42;
  const hasNearMiss = aimQuality > nearMissMinAimQuality;
  const points = hasNearMiss
    ? Math.round(config.points.nearMissBase + aimQuality * config.points.aimBonus)
    : config.points.noAim;
  events.push({
    type: hasNearMiss ? "near_miss" : "no_aim",
    points,
    reasonKey: hasNearMiss ? "reward.reason.nearMiss" : "reward.reason.noAim",
    source: {
      aimQuality,
      missImpact: Boolean(context?.missImpact),
    },
  });

  return createReward({
    points,
    events,
    feedbackKey: hasNearMiss ? "status.missNear" : "status.missLowQuality",
  });
}

export function getCollectionGoalProgress(collection, collectionGoals) {
  return collectionGoals.map((goal) => {
    const ownedKinds = goal.requiredPrizeKinds.filter((kind) => getCollectionCount(collection, kind) > 0);
    return {
      goalId: goal.id,
      titleKey: goal.titleKey,
      physicalRewardKey: goal.physicalRewardKey,
      current: ownedKinds.length,
      required: goal.requiredPrizeKinds.length,
      completed: ownedKinds.length >= goal.requiredPrizeKinds.length,
      requiredPrizeKinds: goal.requiredPrizeKinds,
      ownedKinds,
    };
  });
}

function createReward({
  points,
  events,
  feedbackKey,
  prizeAdded = false,
  duplicateConverted = false,
  collectionDelta = null,
  presentationMode = "toast",
}) {
  return {
    points,
    coinDelta: points,
    tickets: points,
    events,
    prizeAdded,
    duplicateConverted,
    collectionDelta,
    feedbackKey,
    presentation: {
      mode: presentationMode,
      bannerKey: presentationMode === "win_modal" ? "reward.banner.win" : "reward.banner.points",
    },
  };
}

function getDropPoints(context, config, progress, stage) {
  const gripStability = context?.gripStability ?? 0;
  const distanceProgress = progress ?? context?.transportProgress ?? 0;
  const base = stage === "carry" ? config.points.carryBase : config.points.liftBase;
  return Math.round(
    base
      + gripStability * config.points.gripBonus
      + distanceProgress * config.points.distanceBonus,
  );
}

function getCollectionDelta({ prize, collection, collectionGoals, duplicate }) {
  const projectedCollection = new Map(collection ?? []);
  projectedCollection.set(prize.kind, getCollectionCount(projectedCollection, prize.kind) + 1);
  const goalProgress = getCollectionGoalProgress(projectedCollection, collectionGoals)
    .find((goal) => goal.requiredPrizeKinds.includes(prize.kind)) ?? null;

  return {
    added: !duplicate,
    duplicate,
    prizeKind: prize.kind,
    count: getCollectionCount(projectedCollection, prize.kind),
    goalProgress,
  };
}

function getCollectionCount(collection, kind) {
  if (!collection) return 0;
  if (collection instanceof Map) return collection.get(kind) ?? 0;
  if (collection instanceof Set) return collection.has(kind) ? 1 : 0;
  return collection[kind] ?? 0;
}
