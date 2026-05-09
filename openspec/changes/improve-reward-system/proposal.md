# Improve Reward System

## Summary

Upgrade Claw Arena's reward loop into a two-part system: caught prizes go into collection, and immediate points convert directly into the player's total coin balance.

## Motivation

The previous design treated tickets as a separate reward currency and left room for tasks, exchange shops, and broader progression. The updated product direction is simpler and more arcade-like:

- The object caught by the claw is the prize.
- Prizes are not limited to dolls; future prize types can include toys, boxes, balls, blind boxes, or other objects.
- Points replace the current ticket concept and convert directly into total coins.
- The separate coin-insert step should be removed so players can grab continuously while their total coin balance is at least one round cost.
- When coins are insufficient, the player should be guided to recharge.
- Collection goals should exist, and completing a goal can unlock a physical-prize redemption state.
- The main screen should focus on playing, while caught prizes should be viewed in a collection modal.
- A successful catch should trigger a strong near-fullscreen reward presentation.

This keeps the first implementation focused while making the reward experience clearer and more satisfying.

## Goals

- Replace the user-facing ticket concept with points that directly add back to total coins.
- Remove the manual coin-insertion flow and charge the round cost when the player starts a grab.
- Allow grabbing whenever `balance >= PLAY_COST`; block play and show recharge guidance otherwise.
- Treat the caught object as a prize and add successful catches to collection.
- Generalize prize language so prizes are not assumed to be dolls.
- Remove the main-screen prize-pool inventory display and provide a caught-prize collection modal instead.
- Show a near-fullscreen success modal with banner, prize visual, prize name, rarity, collection goal progress, and points converted to coins.
- Add collection goals that can unlock physical-prize redemption state.
- Keep reward and collection settlement engine-neutral and independent from Three.js objects.

## Non-Goals

- Do not add daily tasks, achievements, decoration exchanges, or a full point shop in this change.
- Do not implement real shipping, address collection, order fulfillment, or physical-prize inventory yet.
- Do not replace the probability model in this change.
- Do not bind reward settlement to Three.js meshes or renderer-only state.

## User Impact

Players can start a grab directly when they have enough total coins. Partial successes return points into the coin balance, making play feel more continuous. Successful catches feel more celebratory and clearly contribute to collection goals.

## References

- Detailed design source: `docs/reward-system-design.md`
- Existing probability and reward design: `docs/probability-reward-design.md`
- Current core reward logic: `src/core/reward-rules.js`
- Current reward config: `src/core/game-config.js`

