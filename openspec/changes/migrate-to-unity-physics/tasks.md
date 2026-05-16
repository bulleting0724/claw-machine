## 1. Baseline And Contracts

- [x] 1.1 Document the current Three.js playable baseline, including claw movement, grab flow, reward settlement, collection, and known visual limitations.
- [x] 1.2 Define the engine-neutral game configuration export shape for prizes, machine bounds, play area, probability-relevant metadata, and reward-relevant metadata.
- [x] 1.3 Define the engine-neutral `GrabResult` schema for success, prize identity, close position, contact points, grip quality, drop stage, final prize states, and impacted prize data.
- [x] 1.4 Add schema examples for one successful grab, one lift drop, one carry drop, and one miss with impact feedback.
- [x] 1.5 Validate that the existing Three.js flow can be mapped to the proposed `GrabResult` shape without losing settlement inputs.

## 2. Shared Data Export

- [x] 2.1 Add an export path for prize descriptors, machine dimensions, play area mapping, and physics-relevant tuning values.
- [x] 2.2 Keep exported data free of Three.js mesh, material instance, DOM, and browser-only objects.
- [x] 2.3 Add a validation script or check that exported config includes required Unity fields such as size, weight class, slipperiness, shape stability, and collection identity.
- [x] 2.4 Produce a runnable Three.js reference build after adding the export path.

## 3. Unity Prototype Setup

- [x] 3.1 Create or document the Unity project location and version requirement.
- [ ] 3.2 Build a standalone Unity scene with a cabinet floor, movable claw, exit area, and several prizes.
- [ ] 3.3 Implement keyboard or simple UI controls for moving, lowering, closing, lifting, carrying, and releasing the claw.
- [ ] 3.4 Produce a runnable Unity prototype build or editor play-mode scene for the first physics milestone.

## 4. Unity Physics Contact Prototype

- [ ] 4.1 Implement prize rigid bodies using compound colliders or equivalent simple soft-plush approximation.
- [ ] 4.2 Implement claw fingers with colliders and joint/contact behavior that visibly presses against the target prize.
- [ ] 4.3 Implement held-prize behavior using joints or constraints so successful grabs do not show floating gaps.
- [ ] 4.4 Implement drop impact so a falling prize can push, roll, or rebound nearby prizes.
- [ ] 4.5 Validate the prototype with at least one successful grab, one failed edge contact, and one dropped-prize collision.

## 5. Unity And Core Integration

- [ ] 5.1 Load exported prize and machine configuration into the Unity prototype.
- [ ] 5.2 Map Unity world positions to the same board-coordinate model used by the current core gameplay.
- [ ] 5.3 Emit `GrabResult` data from Unity after each grab attempt.
- [ ] 5.4 Compare Unity-emitted results against current reward and collection settlement expectations.
- [ ] 5.5 Keep the Three.js client runnable and documented as the reference client during integration.

## 6. Unity Vertical Slice

- [ ] 6.1 Build a Unity vertical slice with one complete playable round from claw movement to reward feedback.
- [ ] 6.2 Add basic collection/progress presentation or a bridge back to existing reward UI for the vertical slice.
- [ ] 6.3 Add local run instructions and validation steps for the Unity vertical slice.
- [ ] 6.4 Produce a runnable Windows Unity build candidate for the vertical slice.

## 7. Decision Gate And Documentation

- [ ] 7.1 Document whether Unity physics quality is good enough to continue toward primary-client replacement.
- [ ] 7.2 Compare Unity and Three.js clients on visual realism, performance, implementation cost, maintainability, and Steam readiness.
- [ ] 7.3 Decide whether Unity becomes the primary PC/Steam client, remains a physics prototype, or pauses.
- [ ] 7.4 Update `PRODUCT.md`, relevant docs, and `.agents/TASKS.md` with completed milestones, validation results, and next recommended change.
