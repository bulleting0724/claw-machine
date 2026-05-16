## Context

Claw Arena currently separates much of the game domain into `src/core` and `src/assets`, while `src/scene-adapter.js` translates that data into Three.js visuals and animation-driven physics. This structure is a good starting point for a Unity migration, but the existing adapter still owns physical contact, claw movement visuals, prize drop animation, and collision-like feedback.

The desired target is not a single rewrite. The safer path is a sequence of runnable milestones:

```text
Current Three.js reference
        │
        ▼
Engine-neutral contracts and exported config
        │
        ▼
Standalone Unity physics prototype
        │
        ▼
Unity consumes shared prize/game config
        │
        ▼
Unity returns GrabResult to shared settlement logic
        │
        ▼
Unity desktop client reaches feature parity
```

The migration should allow the current Web/Electron version and the Unity prototype to coexist. Until Unity reaches feature parity, Three.js remains the playable reference implementation.

## Goals / Non-Goals

**Goals:**

- Define a staged Unity migration where each phase has a runnable deliverable.
- Preserve existing gameplay rules, reward settlement, collection goals, prize metadata, and probability tuning as engine-neutral data or logic.
- Define a stable adapter contract for grab simulation results, contact points, drop results, and final prize state.
- Create a standalone Unity physics prototype focused on the hard visual problems: claw contact, prize compression, pile collision, drop impact, and no-floating held prizes.
- Integrate Unity with shared configuration before replacing the main client.
- Keep Steam packaging progress independent so current Electron work can continue.

**Non-Goals:**

- Do not replace the main game with Unity in the first step.
- Do not port every UI screen before the Unity physics prototype proves the contact model.
- Do not move reward/probability rules into Unity unless a later change explicitly decides to do so.
- Do not require Steamworks SDK integration for the first Unity prototype.
- Do not require true soft-body simulation in the first prototype; collider compounds and joint-based approximation are acceptable if visually believable.

## Decisions

### Use shared contracts before shared runtime

The first architecture goal is a data and result contract, not a shared JS/C# runtime. JavaScript can export prize/game config as JSON, Unity can consume that JSON, and Unity can emit a `GrabResult` shape that mirrors the current round settlement inputs.

Alternatives considered:

- Port all JS core logic to C# immediately: cleaner for a full Unity product, but too large and risky before physics feasibility is proven.
- Embed the Web app inside Unity: faster visually, but does not solve physical contact realism.

### Keep Three.js as a playable reference until Unity feature parity

The Three.js version remains valuable as a baseline for controls, reward behavior, collection flow, and Steam-ready packaging. Unity work should not block or destabilize it.

Alternatives considered:

- Stop Three.js work and rewrite in Unity: simpler focus, but creates a long period with no reliable playable build.

### Prototype physics before UI parity

The first Unity deliverable should be a physics sandbox with claw, prizes, pile, and exit, not the full product UI. The hardest uncertainty is whether Unity physics can create the expected claw-prize contact and pile response.

Alternatives considered:

- Build the full Unity game first: gives a more complete target, but delays learning about the most important physical risks.

### Use compound colliders and joints before advanced soft-body systems

Prize softness can start with capsule/sphere compound colliders, configurable joints, spring settings, contact materials, and squash visual deformation. True soft-body simulation can be evaluated later if the approximation is not enough.

Alternatives considered:

- Use full soft-body physics immediately: more realistic in theory, but higher complexity and performance risk.
- Use one rigid collider per prize: simpler, but less likely to solve the current visual overlap/contact complaints.

### Treat Unity as an engine adapter at first

Unity should initially own rendering, rigid bodies, joints, contacts, and physical feedback. Core settlement remains outside the engine boundary where possible.

Recommended result shape:

```text
GrabResult
- success
- prizeId
- closePosition
- contactPoints[]
- gripQuality
- dropped
- dropStage
- dropPosition
- impactedPrizes[]
- finalPrizeStates[]
```

## Risks / Trade-offs

- **Unity prototype looks better but diverges from reward rules** -> Keep a strict exported config and `GrabResult` contract; compare Unity and Three.js settlement output.
- **True soft-body behavior becomes too expensive** -> Start with compound colliders, joint tuning, and visual squash; reserve real soft-body work for a later spike.
- **Two clients double maintenance** -> Limit Unity work to explicit milestones and avoid duplicating product UI until physics is proven.
- **Config drift between JS and Unity** -> Generate or validate shared JSON config and treat it as the bridge.
- **Steam work and Unity work compete** -> Keep `prepare-steam-release-build` independent and let it ship the current client while Unity matures.
- **Physical realism changes perceived probability fairness** -> Preserve probability/reward logic as much as possible and use physics outputs as inputs to the existing settlement model.

## Migration Plan

1. Stabilize current Three.js reference behavior and document its playable baseline.
2. Define engine-neutral config and result schemas.
3. Add export/validation for prize, machine, play area, probability, and reward-relevant metadata.
4. Create a standalone Unity prototype with a claw, prize pile, exit, and physics-driven grab loop.
5. Tune claw-prize contact until a successful grab visually shows contact rather than floating.
6. Make Unity consume exported config.
7. Make Unity output `GrabResult` and compare reward settlement against the current core model.
8. Build a Unity vertical slice with controls, one full round, reward feedback, and collection progress.
9. Decide whether Unity becomes the primary Steam client or remains a physics prototype.
10. If approved, port remaining UI/platform features and produce a Unity PC candidate build.

Rollback strategy: keep Three.js as the shippable client until Unity reaches explicit parity gates. If Unity physics or workflow proves too costly, archive the prototype and continue improving the Three.js adapter.

## Open Questions

- Should Unity be a new sibling project directory, such as `unity/ClawArena`, or a separate repository?
- Should the first Unity prototype use built-in PhysX only, or evaluate Unity packages for soft-body approximation?
- Which state should remain authoritative in the long term: JS core, Unity C# core, or a generated shared model?
- Should the Steam version ship on Electron first while Unity matures, or wait for Unity as the primary client?
- How much physical randomness should come from Unity simulation versus the existing probability model?
