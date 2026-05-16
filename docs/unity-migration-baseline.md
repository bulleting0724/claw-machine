# Unity Migration Baseline

This document records the current playable Three.js reference behavior before Unity physics work begins. It is the comparison target for Unity milestones.

## Current Runnable Reference

- Web reference: `python -m http.server 4173 --bind 127.0.0.1`, then open `http://127.0.0.1:4173/`.
- PC reference: Electron can run the current app through `npm run electron:dev`.
- The reference client remains the playable source while Unity migration is in progress.

## Current Play Loop

1. The player moves the claw with keyboard arrows or direction buttons.
2. The player starts a grab when their balance is at least the configured play cost.
3. The claw descends, closes at the lowest point, and asks the scene adapter for a target based on the close position.
4. Core probability logic calculates aim quality, grip stability, catch chance, lift drop chance, and carry drop chance.
5. The scene adapter animates lift, carry, drop, collision feedback, or exit release.
6. Core reward logic settles points, converted coins, collection progress, and success presentation.

## Existing Engine Boundary

Current core modules already contain reusable gameplay rules:

- `src/core/game-config.js`: play cost, play area, movement step, probability config, reward config.
- `src/core/probability-model.js`: aim quality, grip stability, catch/drop probabilities, machine state.
- `src/core/reward-rules.js`: points, coin delta, collection delta, presentation mode.
- `src/core/prize-rules.js`: prize pool generation, board distance, nearest available prize.
- `src/assets/prize-definitions.js`: engine-neutral prize descriptors.
- `src/assets/machine-definitions.js`: machine, claw, pile, and physics-like tuning descriptors.

Current Three.js-specific behavior lives in `src/scene-adapter.js`.

## Known Visual Limits To Compare Against Unity

- Held prizes can still appear visually disconnected if the claw-to-prize contact points do not align with the visible plush surface.
- Pile compression and collision are animation-driven rather than solved by true rigid body contacts.
- Miss, lift drop, and carry drop impacts approximate neighboring prize movement rather than using a physics solver.
- Plush softness is represented through geometry scale, outlines, contact shadows, and material cues rather than deformable bodies.

## Unity Success Criteria For Replacement

Unity should not replace the current client until it can demonstrate:

- A complete playable grab loop.
- Visible claw tip contact or pressure on a held prize with no obvious floating gap.
- Physics-driven prize pile response when a prize drops or rolls into neighbors.
- Engine-neutral `GrabResult` output sufficient for current reward and collection settlement.
- A runnable Windows build or editor play-mode scene for each approved milestone.
