# Tasks

## 1. Economy And Flow

- [x] 1.1 Remove or bypass the manual coin-insert state so a round starts directly from the grab action.
- [x] 1.2 Require `balance >= PLAY_COST` before starting a grab.
- [x] 1.3 Deduct `PLAY_COST` when the grab starts.
- [x] 1.4 Convert earned points directly back into `balance` after settlement.
- [x] 1.5 Show recharge guidance when `balance < PLAY_COST`.

## 2. Reward Core

- [x] 2.1 Rename the user-facing ticket concept to points while keeping a compatibility path for existing fields if needed.
- [x] 2.2 Update `REWARD_CONFIG` to use point categories and coin-conversion settings.
- [x] 2.3 Update `calculateRoundReward` to return `points`, `coinDelta`, `events`, `collectionDelta`, and `presentation`.
- [x] 2.4 Preserve engine-neutral reward inputs from `roundContext` and prize descriptors.
- [x] 2.5 Ensure reward logic never depends on Three.js mesh objects.

## 3. Prize Collection

- [x] 3.1 Generalize copy and data assumptions from dolls to prizes.
- [x] 3.2 Add successful catches to collection.
- [x] 3.3 Track duplicate catches and convert duplicates into points.
- [x] 3.4 Add collection goal definitions using existing prize metadata such as `collectionSet` or new `collectionGoalId`.
- [x] 3.5 Track collection goal progress and completed state.

## 4. UI And Presentation

- [x] 4.1 Remove the main-screen prize-pool inventory display.
- [x] 4.2 Add a button that opens a caught-prize collection modal.
- [x] 4.3 Show collected prizes, duplicate counts, and collection goal progress in the modal.
- [x] 4.4 Add a near-fullscreen success modal for caught prizes.
- [x] 4.5 The success modal should show banner, prize visual/icon, prize name, rarity, collection goal progress, and points converted to coins.
- [x] 4.6 Keep failure and drop feedback lightweight, using status/toast feedback instead of the success modal.
- [x] 4.7 Adapt the modal layouts for mobile Web, Android, iOS, PC, and Electron.

## 5. Physical Redemption Placeholder

- [x] 5.1 Show a redemption-ready state when a collection goal is completed.
- [x] 5.2 Keep real-world fulfillment as a placeholder only.
- [x] 5.3 Document that real redemption requires account, address, order, inventory, anti-abuse, server settlement, and compliance work.

## 6. Validation

- [x] 6.1 Run JavaScript syntax checks for changed core, app, scene adapter, and i18n files.
- [x] 6.2 Simulate miss, near miss, lift drop, carry drop, first win, and duplicate win reward results.
- [x] 6.3 Verify balance decreases by `PLAY_COST` on grab and increases by earned points after settlement.
- [x] 6.4 Verify play is blocked and recharge guidance appears when balance is below `PLAY_COST`.
- [x] 6.5 Smoke-test the static app locally.

## 7. Documentation

- [x] 7.1 Update `PRODUCT.md` for the no-insert flow, point-to-coin model, prize collection, and success modal.
- [x] 7.2 Keep `docs/reward-system-design.md` aligned with implementation.
- [x] 7.3 Update `.agents/TASKS.md` after implementation.

## 8. No-Aim Miss Adjustment

- [x] 8.1 Update reward rules so a low-quality miss with no meaningful aim earns 0 points.
- [x] 8.2 Keep near-miss, lift-drop, carry-drop, win, and duplicate-win point rewards intact.
- [x] 8.3 Update product/OpenSpec design and i18n copy for no-point low-quality misses.

## 9. Miss Threshold Alignment

- [x] 9.1 Align low-quality miss feedback and near-miss reward thresholds so "no points earned" never grants converted coins.
- [x] 9.2 Validate the mid-quality miss case that previously displayed no-point feedback while adding points.
