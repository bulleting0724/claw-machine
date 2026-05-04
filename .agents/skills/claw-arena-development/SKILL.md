---
name: claw-arena-development
description: Maintain and extend the Claw Arena 3D demo. Use when updating gameplay, Three.js rendering, asset/resource definitions, physics-like animation, platform adaptation, deployment, documentation, or task tracking in this project; especially when changes must preserve PRODUCT.md design intent, update .agents/TASKS.md, support Web/Android/iOS/PC considerations, separate core logic from assets and platform-specific code, and keep future physics-engine replacement feasible.
---

# Claw Arena Development

## Required Workflow

Before any code change:

1. Read `PRODUCT.md`.
2. Read `.agents/TASKS.md`.
3. Inspect the files directly affected by the request.
4. Identify whether the change belongs to core gameplay, rendering, platform adaptation, configuration, documentation, or deployment.
5. Write a brief design summary before editing files. Include the intended behavior, impacted layers, platform considerations, and validation plan.
6. Only begin coding after the design summary is clear.

After completing any code change:

1. Run the narrowest useful validation available, such as `node --check src/app.js`, `node --check src/scene-adapter.js`, or static server checks.
2. Update `.agents/TASKS.md` with what changed, the files touched, and validation performed.
3. Mention any validation that could not be run.

## Design Sources

Treat `PRODUCT.md` as the source of product intent. Keep code behavior, docs, and deployment instructions aligned with it. If implementation changes product behavior, update `PRODUCT.md` in the same turn.

Treat `.agents/TASKS.md` as the source of completed work history. Do not rely only on chat history for project state.

## Architecture Rules

Keep core and platform-specific concerns separate:

- Core gameplay: state, probabilities, prize pool, catch/drop rules, play area, inventory, and task-independent game parameters.
- Asset/resources: object shapes, colors, materials, labels, model descriptors, mesh recipes, texture references, animation clips, and engine-neutral object metadata.
- Rendering adapter: Three.js scene construction, animation, camera controls, visual effects, and current physics-like motion.
- Platform layer: Web DOM controls, responsive layout, input mapping, mobile touch behavior, Docker/static hosting, and any future Android/iOS/PC shell integration.

Prefer stable interfaces between layers. For example, keep scene operations behind methods like `mountPrizes`, `setClawPosition`, `setCamera`, and `playGrab` instead of leaking Three.js objects into `app.js`.

## Asset And Business Logic Separation

Separate business rules from object resources whenever creating or refactoring code.

Recommended target structure:

```text
src/
  core/
    game-config.js
    game-state.js
    prize-rules.js
  assets/
    prize-definitions.js
    machine-definitions.js
    material-tokens.js
  adapters/
    three-scene-adapter.js
    web-input-adapter.js
```

Keep these out of business logic:

- Three.js geometry construction details.
- Prize shape recipes, color values, material roughness/metalness, emissive settings, texture paths, and model scale.
- Machine cabinet, claw, cable, rail, and exit visual definitions.
- Engine-specific mesh/material instances.

Keep these in core business logic:

- Play cost, balance, coin state, prize inventory, catch/drop probabilities, catch radius, play area, and result settlement.
- Engine-neutral positions and board coordinates.
- Result objects such as `{ success, prizeId, dropped, dropStage, dropPosition }`.

Asset definitions should be engine-neutral where possible. Prefer plain data descriptors such as:

```js
{
  id: "bunny",
  visualType: "soft-toy",
  shape: "bunny",
  color: "#ff9fbd",
  size: 1.08,
  material: "plush"
}
```

Rendering adapters may translate these descriptors into Three.js meshes today and Unity/Babylon/another engine later. Do not let `app.js` import Three.js or engine-specific asset constructors.

## Platform Adaptation

Consider Web, Android, iOS, and PC whenever changing UI, input, layout, or performance:

- Web/PC: keyboard, mouse, wheel zoom, desktop layout, high-DPI rendering.
- Mobile Web/Android/iOS: touch gestures, small screens, safe areas, sticky controls, viewport height, battery and GPU cost.
- Native shells later: keep game logic portable and avoid hard coupling to browser-only APIs outside the platform layer.

When adding input behavior, provide pointer/touch-friendly behavior and keep keyboard or button alternatives.

## Physics And Engine Replacement

Keep physics-like behavior configurable and replaceable:

- Store gameplay probabilities and physical tuning values near the top of the relevant module or in an explicit config object.
- Avoid mixing gameplay rules with Three.js mesh construction.
- Keep collision/catch/drop decisions expressible in board coordinates or domain data, not only in renderer-specific coordinates.
- Return result objects from scene actions instead of mutating app state invisibly.
- Keep physical parameters separate from visual asset descriptors. Platform-specific or engine-specific tuning may live in adapter config, while gameplay probabilities belong in core config.

Design new scene code so a future Unity 3D, Babylon.js, Rapier, cannon-es, or server-driven physics implementation can replace `SceneAdapter` with minimal changes to `app.js`.

## Change Checklist

Use this checklist for every implementation task:

- Read `PRODUCT.md`.
- Read `.agents/TASKS.md`.
- Write a brief design summary before coding.
- Preserve or update documented product behavior.
- Keep core logic reusable across platforms.
- Move visual asset/resource data out of business logic when touching related code.
- Keep platform-specific code isolated.
- Consider Web, Android, iOS, and PC input/layout implications.
- Keep physics parameters configurable.
- Validate changed JavaScript or deployment files.
- Update `.agents/TASKS.md`.

## Task Log Format

Append entries to `.agents/TASKS.md` using this shape:

```markdown
## YYYY-MM-DD - Short Task Title

- Request: One sentence summary.
- Changes: Files and behavior changed.
- Platform notes: Web/Android/iOS/PC considerations.
- Validation: Commands or checks run.
- Follow-ups: Remaining risks or next steps, or `None`.
```
