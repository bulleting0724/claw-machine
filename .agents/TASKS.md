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
