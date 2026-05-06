export function calculateRoundReward({ outcome, context, prize, collection, config }) {
  if (outcome === "win" && prize) {
    const isDuplicate = collection.has(prize.kind);
    return {
      tickets: isDuplicate ? prize.duplicateValue : prize.ticketValue,
      prizeAdded: !isDuplicate,
      duplicateConverted: isDuplicate,
      feedbackKey: isDuplicate ? "status.winDuplicate" : "status.win",
    };
  }

  if (outcome === "lift_drop") {
    return {
      tickets: getDropTickets(context, config, config.liftDropProgress),
      prizeAdded: false,
      duplicateConverted: false,
      feedbackKey: "status.liftDrop",
    };
  }

  if (outcome === "carry_drop") {
    const feedbackKey = context?.distanceFactor > 0.55 ? "status.carryDropFar" : "status.carryDropSway";
    return {
      tickets: getDropTickets(context, config, config.carryDropProgress),
      prizeAdded: false,
      duplicateConverted: false,
      feedbackKey,
    };
  }

  const aimQuality = context?.aimQuality ?? 0;
  return {
    tickets: Math.round(config.baseTryTickets + aimQuality * config.aimTicketBonus),
    prizeAdded: false,
    duplicateConverted: false,
    feedbackKey: aimQuality > 0.42 ? "status.missNear" : "status.missLowQuality",
  };
}

function getDropTickets(context, config, progress) {
  const gripStability = context?.gripStability ?? 0;
  const distanceProgress = progress ?? context?.transportProgress ?? 0;
  return Math.round(
    config.baseDropTickets
      + gripStability * config.gripTicketBonus
      + distanceProgress * config.distanceTicketBonus,
  );
}
