## Why

The current Three.js version can simulate claw movement, swing, drop, and prize feedback, but the claw-to-prize contact and piled-prize collision behavior still has a visible ceiling because it is animation-driven rather than true physics-driven. A Unity 3D physics path can deliver more believable claw contact, prize compression, collision chains, and Steam-ready PC visuals, but it should be introduced in phases so every step remains playable and the existing core gameplay is not discarded too early.

## What Changes

- Define a staged Unity migration path where each phase produces a runnable deliverable.
- Introduce an engine-neutral gameplay/physics adapter contract so Three.js and Unity can implement the same round flow.
- Preserve existing core gameplay, probability, reward, collection, and prize descriptor logic as the source of truth while Unity replaces rendering and physical simulation over time.
- Add a standalone Unity physics prototype phase focused on claw-prize contact, soft plush approximation, pile collision, and drop impact.
- Add a Unity integration phase that consumes exported game/prize configuration and returns engine-neutral grab results for existing reward settlement.
- Add a Unity client phase that can become the primary PC/Steam build after it reaches feature parity.
- Keep the current Three.js/Electron path runnable throughout the migration and use it as the reference implementation until Unity is ready.
- Coordinate with the existing `prepare-steam-release-build` change: Steam-ready packaging for the current app can proceed independently while Unity migration is designed and prototyped.

## Capabilities

### New Capabilities

- `unity-physics-migration`: Covers staged migration from the current Three.js animation-driven scene to a Unity 3D physics-driven client, with engine-neutral contracts and runnable deliverables at each phase.

### Modified Capabilities

- None.

## Impact

- Affects architecture boundaries between core gameplay, engine adapters, asset descriptors, and platform packaging.
- Adds future Unity project structure, exported configuration files, and adapter/result schemas.
- Requires defining a stable `GrabResult`/round-result contract that can be produced by Three.js today and Unity later.
- Requires documentation and validation for each runnable milestone.
- Does not immediately remove or replace the existing Three.js app.
