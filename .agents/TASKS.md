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

## 2026-05-04 - Prize Boundary Visual Pass

- Request: Improve the soft toy pile so overlapping prizes keep visible individual boundaries instead of appearing fused.
- Changes: Updated `src/assets/machine-definitions.js` with slightly higher stack layer spacing, lower maximum compression, outline scale, and contact shadow opacity. Added plush boundary/contact-shadow tokens in `src/assets/material-tokens.js`. Updated `src/scene-adapter.js` to render dark back-side outlines on prize bodies and appendages, add contact shadow discs, and reduce compression-driven horizontal expansion. Updated `PRODUCT.md` to document the visual boundary intent.
- Platform notes: Change stays in asset/resource and Three.js rendering layers, preserving core gameplay and board-coordinate logic for Web, Android, iOS, and PC shells. The extra meshes are lightweight but should still be checked on low-end mobile GPUs.
- Validation: Ran `node --check` for `src/scene-adapter.js`, `src/assets/machine-definitions.js`, and `src/assets/material-tokens.js`; checked local static server returns 200 for updated scene and asset modules. Attempted Playwright visual verification, but Playwright is not installed in the local project.
- Follow-ups: Verify visually on desktop and mobile; tune `outlineScale`, `contactShadowOpacity`, and `layerHeight` if the boundary reads too heavy or too subtle.

## 2026-05-05 - Electron PC Quick Package

- Request: Use Electron to quickly package the current project as a runnable PC application.
- Changes: Added `package.json` with Electron/electron-builder dependencies and scripts, added `electron/main.cjs` to open the existing `index.html` in a desktop window, added `docs/electron-pc-packaging.md`, added `.gitignore` entries for generated Electron/npm outputs, installed npm dependencies, and updated `PRODUCT.md` with the PC packaging workflow.
- Platform notes: Adds a PC/Electron shell without changing core gameplay, assets, or Three.js scene logic. The quick PC package still relies on the existing Three.js CDN import map, so offline/Steam-ready packaging still needs dependency localization.
- Validation: Ran `node --check electron/main.cjs`, `node --check src/app.js`, and `node --check src/scene-adapter.js`; installed dependencies with `npm.cmd install`; generated `dist/win-unpacked` with `npm.cmd run pack:win`; launched `dist/win-unpacked/Claw Arena Demo.exe` and confirmed the Electron process stayed running during a smoke check. `npm.cmd run dist:win` for NSIS installer was attempted but failed because downloading `winCodeSign` from GitHub timed out, so the quick package uses the unpacked Windows app target.
- Follow-ups: Localize Three.js dependencies, add app icon, enable Windows resource editing/code signing for formal installers, and rerun `npm run dist:win` when GitHub binary downloads are stable.

## 2026-05-05 - Probability And Reward Design

- Request: Create a design document for a more natural probability model and reward system before implementation.
- Changes: Added `docs/probability-reward-design.md` describing aim quality, grip stability, staged catch/drop probabilities, machine state drift, reward tickets, duplicate handling, feedback messages, configuration structure, result objects, validation metrics, and phased implementation.
- Platform notes: The design keeps probability and reward logic in reusable core modules so Web, Android, iOS, PC/Electron, and future engine adapters can share the same gameplay model.
- Validation: Created the Markdown design document and checked that it contains the intended top-level sections.
- Follow-ups: Implement `src/core/probability-model.js` and `src/core/reward-rules.js`, then add simulation checks before tuning live values.

## 2026-05-05 - Probability And Reward Model Implementation

- Request: Implement the probability and reward system from the design document, updating the design first if implementation needs extra structure.
- Changes: Added the `roundContext` implementation note to `docs/probability-reward-design.md`; replaced fixed catch/lift/carry probabilities with `PROBABILITY_CONFIG`; added `src/core/probability-model.js` for aim quality, grip stability, staged drop checks, and machine-state drift; added `src/core/reward-rules.js` for win/drop/miss ticket rewards and duplicate conversion; extended prize definitions with weight, slipperiness, shape stability, ticket values, and duplicate values; updated `src/app.js` to reuse one round context through pick, lift, carry, settlement, and feedback; added ticket display and interpolated status messages; updated `PRODUCT.md` with the new model.
- Platform notes: Probability and reward logic now lives in engine-neutral core modules for Web, Android, iOS, PC/Electron, and future Unity/Babylon/physics-engine adapters. UI changes are small and use existing responsive wallet/status areas.
- Validation: Ran `node --check` for `src/app.js`, `src/scene-adapter.js`, `src/core/probability-model.js`, `src/core/reward-rules.js`, `src/core/game-config.js`, `src/assets/prize-definitions.js`, `src/i18n.js`, and `electron/main.cjs`; ran a 1000-round simulation for center, edge, and outside landing offsets; verified the local static server returns 200 for `src/app.js`.
- Follow-ups: Refresh the in-app browser and tune `machineStrength`, `aimCurve`, lift/carry drop weights, and ticket rewards from real play feel.

## 2026-05-05 - Claw Visual Grip Pass

- Request: Improve the claw visual because open/closed state was unclear and caught prizes looked fake without a visible contact point.
- Changes: Enhanced `src/assets/machine-definitions.js` with wider open/closed/held claw tuning and contact-marker parameters; added claw grip pad, edge light, and contact mark material tokens; rebuilt the Three.js claw in `src/scene-adapter.js` with a larger metal palm, collar, joints, curved hooks, rubber pads, and bright edges; changed claw close/release into animated transitions; added per-grab contact profiles, visible contact marks on the prize, offset hanging from the grabbed point, and held-prize tilt/sway. Updated `PRODUCT.md` to document the clearer claw and contact-point behavior.
- Platform notes: Changes stay in the Three.js rendering adapter and engine-neutral visual tuning assets. Core gameplay, probability, reward, Web controls, Android/iOS touch behavior, and PC/Electron shell logic are unchanged.
- Validation: Ran `node --check` for `src/scene-adapter.js`, `src/assets/machine-definitions.js`, and `src/assets/material-tokens.js`; verified a temporary local static server returns 200 for the updated scene and asset modules.
- Follow-ups: Refresh the browser and visually tune `openSpread`, `heldSpread`, contact marker size, and hang offsets after hands-on play from front and top camera views.

## 2026-05-05 - Arcade Claw Reference Pass

- Request: Make the claw closer to the referenced arcade-claw screenshot, with a white carriage, segmented shaft, and long curved prongs.
- Changes: Updated `src/assets/machine-definitions.js` with carriage dimensions and wider arcade-style claw spread values; added white shell and dark joint material tokens in `src/assets/material-tokens.js`; updated `src/scene-adapter.js` to add a top moving carriage box with dark side cap and rollers, a segmented telescoping center shaft, slimmer white three-prong arms, dark hinge joints, long curved hook sections, side link rods, and darker claw pads. Updated `PRODUCT.md` to describe the reference-style claw model.
- Platform notes: This is a rendering/asset pass only. Core gameplay, probability, rewards, Web/mobile/PC input, and future engine-neutral gameplay contracts are unchanged.
- Validation: Ran `node --check` for `src/scene-adapter.js`, `src/assets/machine-definitions.js`, and `src/assets/material-tokens.js`; verified a temporary local static server returns 200 for the updated scene and asset modules.
- Follow-ups: Check the in-browser visual from front and top cameras; tune claw scale and arm curvature if it appears too large relative to the prize pile.

## 2026-05-05 - Claw Arm Cohesion Fix

- Request: Fix the arcade-style claw because the prong parts were visually scattered and looked broken apart.
- Changes: Reduced arcade claw spread values in `src/assets/machine-definitions.js`; rebuilt each prong in `src/scene-adapter.js` as a single controlled arm hierarchy with one pivot, one child arm group, aligned joints, shorter continuous upper/hook segments, and restrained yaw splay so child parts remain attached during open/close.
- Platform notes: Rendering-only fix for the Three.js adapter. Core gameplay, rewards, input behavior, Web/mobile/PC platform behavior, and future engine-neutral core contracts are unchanged.
- Validation: Ran `node --check` for `src/scene-adapter.js` and `src/assets/machine-definitions.js`; verified a temporary local static server returns 200 for the updated scene and machine-definition modules.
- Follow-ups: Refresh the browser and visually check the front/top cameras; if needed, tune only arm length and spread after confirming the claw no longer separates.

## 2026-05-05 - Continuous Tube Claw Fix

- Request: The claw still looked scattered, so replace the multi-piece prong construction with a non-separating geometry.
- Changes: Set `fingerYawSplay` to `0` in `src/assets/machine-definitions.js`; replaced each claw prong in `src/scene-adapter.js` with one continuous `TubeGeometry` curve plus a small attached joint, highlight tube, pad, and tip. Open/close now rotates one continuous prong mesh per finger instead of several independently placed arm parts.
- Platform notes: Rendering-only Three.js fix. Core probability, reward, input, Web/mobile/PC behavior, and engine-neutral gameplay contracts are unchanged.
- Validation: Ran `node --check` for `src/scene-adapter.js` and `src/assets/machine-definitions.js`; verified a temporary local static server returns 200 for the updated scene and machine-definition modules.
- Follow-ups: Refresh and visually confirm the claw no longer separates. If the silhouette is too simple after this stability fix, tune the continuous curve points rather than adding loose child segments back.

## 2026-05-05 - Claw Hinge Axis Fix

- Request: Fix the claw after the continuous prongs stopped scattering but all three prongs opened together toward one direction.
- Changes: Updated `src/scene-adapter.js` so each claw finger now has a fixed `fingerBase` for its 120-degree radial direction and a child `hinge` group for open/close rotation. `applyClawSpread` now rotates only each hinge on its local X axis, preserving each finger's radial base orientation.
- Platform notes: Rendering-only Three.js adapter fix. Core gameplay, rewards, Web/mobile/PC input, and engine-neutral contracts are unchanged.
- Validation: Ran `node --check src/scene-adapter.js`; verified a temporary local static server returns 200 for the updated scene module.
- Follow-ups: Refresh the browser and confirm the three prongs open radially. If the open angle is too subtle or too wide, tune only `openSpread` and `closedSpread`.

## 2026-05-05 - Claw Close Direction Fix

- Request: Fix the closed claw pose because the prong ends were flaring outward instead of closing around the target.
- Changes: Updated `src/assets/machine-definitions.js` so the continuous tube claw uses a negative `openSpread` for outward opening and positive `closedSpread` / `heldSpread` for inward closing, matching the actual hinge direction of the current curved-prong geometry.
- Platform notes: Rendering tuning only. Core gameplay, rewards, input, Web/mobile/PC platform behavior, and engine-neutral contracts are unchanged.
- Validation: Ran `node --check` for `src/assets/machine-definitions.js` and `src/scene-adapter.js`; verified a temporary local static server returns 200 for the updated machine definitions and scene module.
- Follow-ups: Refresh the browser and confirm the closed pose points inward. If the claw closes too tightly or not enough, tune `closedSpread` and `heldSpread` only.

## 2026-05-05 - Claw Wrap And Prize Visual Scale

- Request: Accept the diagnosis that oversized dolls and over-converging claw tips are visual problems, then adjust the implementation.
- Changes: Added a resource-layer `prizeVisualScale` so prize meshes render smaller while core `size` and catch rules remain unchanged; put prize meshes and contact marks under a visual root; tightened `openSpread`, `closedSpread`, and `heldSpread`; retuned the continuous claw curve so closed tips keep a small wrapping radius instead of meeting at one center point; updated `PRODUCT.md` with the visual/logic separation rule.
- Platform notes: Rendering and asset-configuration change only. Web, Android, iOS, and PC keep the same controls and core gameplay contract; future engines can map the visual scale separately from gameplay size.
- Validation: Ran `node --check src/scene-adapter.js` and `node --check src/assets/machine-definitions.js`; verified a temporary local static server returns 200 for `/`, `src/scene-adapter.js`, and `src/assets/machine-definitions.js`.
- Follow-ups: Refresh the browser and visually tune `prizeVisualScale`, `closedSpread`, and `heldSpread` if the claw still appears too loose or too tight around the doll.

## 2026-05-05 - Miss Edge Bump Feedback

- Request: Add feedback when the claw touches a prize edge but fails to hold it.
- Changes: Added `missFeedback` tuning to `src/core/game-config.js`; extended `src/core/probability-model.js` so failed edge contacts emit `missImpact` with target and nearby prize impulses; updated `src/scene-adapter.js` to play short push/rotation bump animations and return updated board positions; updated `src/app.js` to pass miss impact data into the scene and sync impacted prize positions back into business state; updated `PRODUCT.md` with the edge-contact feedback behavior.
- Platform notes: Core impact data stays engine-neutral in board coordinates, while the current Three.js adapter maps it to lightweight animations suitable for Web, Android, iOS, and PC. Future Unity/Babylon/physics-engine adapters can reuse the same `missImpact` contract.
- Validation: Ran `node --check` for `src/app.js`, `src/scene-adapter.js`, `src/core/probability-model.js`, and `src/core/game-config.js`; ran a Node simulation confirming a failed edge contact generates `missImpact`; verified a temporary local static server returns 200 for `/`, `src/app.js`, `src/scene-adapter.js`, and `src/core/probability-model.js`.
- Follow-ups: Refresh the browser and tune `missFeedback.maxTargetImpulse`, `neighborRadius`, and `neighborImpulseRatio` if the bump is too subtle or too strong.

## 2026-05-05 - Supported Prize Pile Settling

- Request: Make the prize pile feel less rigid and less floating while keeping future real physics-engine integration in mind.
- Changes: Updated `src/core/prize-rules.js` so prize generation now records engine-neutral `supportIds`, `pileHeight`, `restingTilt`, and `floatAmount`; upper-layer prizes settle near lower-layer supports instead of using fixed planar stack heights. Updated `src/scene-adapter.js` to render pile height from `pileHeight`, apply resting tilt, reduce independent floating for stacked prizes, and preserve pile metadata when positions sync. Tuned `src/assets/machine-definitions.js` soft-pile height/compression/shadow values and updated `PRODUCT.md` with the support metadata contract.
- Platform notes: The support metadata is board-coordinate and engine-neutral, so Web/Android/iOS/PC renderers can share it. A future Rapier, cannon-es, Unity Physics, or server-side physics pass can use these values as initial placement, fallback settling, or validation data.
- Validation: Ran `node --check` for `src/core/prize-rules.js`, `src/scene-adapter.js`, `src/app.js`, and `src/assets/machine-definitions.js`; generated a sample pool confirming all upper-layer prizes have support IDs and non-integer pile heights; verified a temporary local static server returns 200 for `/`, `src/core/prize-rules.js`, `src/scene-adapter.js`, and `src/assets/machine-definitions.js`.
- Follow-ups: Refresh the browser and visually tune `supportRadius`, `pileHeight` increment, `layerHeight`, and `restingTilt` if the pile becomes too dense or still appears to float from some camera angles.
