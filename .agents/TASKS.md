# Claw Arena Completed Tasks

This file records completed implementation tasks for future agents. Read it before changing code, and append a new entry after every completed modification.

## 2026-05-04 - Project Skill Added

- Request: Create a project skill for disciplined Claw Arena development workflow.
- Changes: Added `.agents/skills/claw-arena-development/SKILL.md` with required design-doc reading, task-log updates, platform adaptation guidance, core/platform separation, and future physics-engine replacement guidance.
- Platform notes: Skill explicitly requires Web, Android, iOS, and PC considerations for UI, input, layout, and performance changes.
- Validation: Created skill files and checked directory presence.
- Follow-ups: None.

## 2026-05-04 - Asset Separation Guidance Added

- Request: Update the project skill to guide future separation of asset resources from business logic for easier engine replacement.
- Changes: Updated `.agents/skills/claw-arena-development/SKILL.md` to require separating core gameplay, asset/resource descriptors, rendering adapters, and platform layers. Added recommended `src/core`, `src/assets`, and `src/adapters` structure plus rules for engine-neutral asset descriptors.
- Platform notes: Guidance keeps Web/Android/iOS/PC shell concerns separate from reusable gameplay and asset metadata.
- Validation: Read `PRODUCT.md`, read `.agents/TASKS.md`, inspected the skill, and updated the task log.
- Follow-ups: Future code refactors should move shapes, colors, materials, mesh recipes, and physical adapter tuning out of `src/app.js` and `src/scene-adapter.js` into dedicated asset/config modules.

## 2026-05-04 - Core And Asset Refactor

- Request: Organize code according to the project skill, then evaluate and address test findings about imprecise grab area and incorrect dropped-prize position.
- Changes: Added `src/core/game-config.js` for gameplay parameters, play area, exit board coordinate, and `MOVE_STEP`; added `src/core/prize-rules.js` for prize-pool generation and distance utilities; added `src/assets/prize-definitions.js`, `src/assets/machine-definitions.js`, and `src/assets/material-tokens.js`; updated `src/app.js` to use core/assets modules; updated `src/scene-adapter.js` to consume machine/material descriptors and expose `updatePrizePosition`; updated `PRODUCT.md` architecture and parameter docs.
- Platform notes: Reduced movement step from `6` to `3` for finer Web/PC keyboard/button control, while keeping the same DOM controls usable on mobile Web/Android/iOS shells. Visual asset descriptors are now easier to map to non-Web engines later.
- Validation: Ran `node --check` for `src/app.js`, `src/scene-adapter.js`, `src/core/game-config.js`, `src/core/prize-rules.js`, `src/assets/prize-definitions.js`, `src/assets/machine-definitions.js`, and `src/assets/material-tokens.js`; checked local static server returns 200 for updated app/scene/core/asset modules.
- Follow-ups: Consider moving `scene-adapter.js` into `src/adapters/three-scene-adapter.js` in a later rename-only pass, and add browser visual verification when the in-app browser automation backend is available.

## 2026-05-04 - Multi-Layer Soft Prize Pile

- Request: Address test findings that prize distribution is still not precise enough, business and visual positions can drift, visible prizes overlap, and the prize count should support several stacked layers.
- Changes: Increased `PRIZE_COUNT` to `72`, added `PRIZE_STACK_LAYERS`, reduced `MOVE_STEP` to `2`, widened `PLAY_AREA`, updated prize-pool generation to distribute prizes across multiple stack layers with deterministic sub-cell jitter, added layer-aware nearest-prize scoring, added soft pile definitions for layer height and compression, made Three.js prize placement use `stackLayer` and `compression`, and made dropped prizes return board coordinates plus layer/compression state for explicit business/visual sync.
- Platform notes: Finer movement helps Web/PC keyboard and button control while retaining mobile button compatibility. Multi-layer soft-pile data remains engine-neutral so Android/iOS/PC shells or future Unity/Babylon renderers can reuse prize metadata.
- Validation: Ran `node --check` for `src/app.js`, `src/scene-adapter.js`, `src/core/game-config.js`, `src/core/prize-rules.js`, `src/assets/machine-definitions.js`, `src/assets/prize-definitions.js`, and `src/assets/material-tokens.js`; checked local static server returns 200 for `src/core/game-config.js`.
- Follow-ups: Browser visual verification is still needed to tune exact overlap/compression aesthetics once in-app browser automation is available.

## 2026-05-04 - Design-First Skill And Play Area Diagnosis

- Request: Update the project skill to require design before coding, and identify whether visible empty cabinet space should be used as prize distribution and grab area.
- Changes: Updated `.agents/skills/claw-arena-development/SKILL.md` to require a brief design summary before file edits. Expanded `PLAY_AREA` in `src/core/game-config.js` to cover more of the board. Added `boardMapping` to `src/assets/machine-definitions.js` and updated `src/scene-adapter.js` to use configurable board-to-world mapping instead of hard-coded center-only ratios. Updated `PRODUCT.md` to document the mapping.
- Platform notes: The expanded board remains engine-neutral and improves Web/PC and mobile control consistency because visual floor coverage, business board coordinates, and claw reach now share the same mapping. Future Android/iOS/PC shells should preserve the same board coordinate contract.
- Validation: Ran `node --check` for `src/scene-adapter.js`, `src/core/game-config.js`, `src/assets/machine-definitions.js`, and `src/app.js`; checked local static server returns 200 for `src/scene-adapter.js`, `src/assets/machine-definitions.js`, and `src/core/game-config.js`.
- Follow-ups: Tune `boardMapping` visually after browser verification if the claw reaches too close to glass or cabinet frame.

## 2026-05-04 - Platform Publishing Documents

- Request: Split the Steam, Android Google Play, and iOS App Store publishing guidance into separate Markdown documents for later reference.
- Changes: Added `docs/publishing-steam.md`, `docs/publishing-google-play.md`, and `docs/publishing-app-store.md` with platform-specific flow, costs, package requirements, compliance notes, Claw Arena adaptation checklists, and timeline estimates.
- Platform notes: Documents explicitly distinguish PC/Steam executable packaging, Android AAB packaging, and iOS App Store packaging while preserving the core/assets/platform separation needed for future engine replacement.
- Validation: Created Markdown documents, verified the `docs` directory exists, and did not modify runtime code.
- Follow-ups: Re-check official platform fees and testing requirements before any real submission, because store policies can change.

## 2026-05-04 - Mobile Button Double-Tap Zoom Fix

- Request: Identify whether direction-button taps on mobile being treated as page double-tap zoom is a problem, and fix it if needed.
- Changes: Updated `styles.css` so buttons and control groups use `touch-action: manipulation`, preventing high-frequency control taps from triggering mobile browser double-tap page zoom. Updated `PRODUCT.md` with mobile interaction notes.
- Platform notes: Fix targets mobile Web/Android/iOS touch behavior while preserving PC mouse/keyboard behavior and keeping Three.js canvas gestures available for camera control.
- Validation: Ran CSS/content checks for the updated touch-action rules and verified the local static server returns 200 for `styles.css`.
- Follow-ups: Test on real iOS Safari and Android Chrome hardware to confirm each browser honors the touch-action behavior consistently.
