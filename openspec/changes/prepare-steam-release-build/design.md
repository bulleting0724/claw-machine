## Context

Claw Arena currently has two runtime shapes: a static browser page and an Electron wrapper that loads `index.html` directly. The 3D scene still relies on an import map pointing at `https://unpkg.com` for Three.js and OrbitControls, which makes the PC package unsuitable for offline Steam installation and fragile under Steam review.

The current Electron package is useful for quick desktop validation, but Steam readiness needs a more explicit build boundary:

```text
src/core + src/assets + src/scene-adapter
        │
        ▼
local web build output
        │
        ▼
Electron desktop shell
        │
        ▼
electron-builder release artifact
        │
        ▼
Steam depot candidate
```

The change should preserve the existing engine-neutral core and asset descriptors. Steam packaging must remain a platform adapter concern rather than changing catch probability, prize settlement, reward rules, or Three.js scene semantics.

## Goals / Non-Goals

**Goals:**

- Produce a local desktop build path that does not depend on CDN resources at runtime.
- Keep Web development and Electron development practical during iteration.
- Make the Electron shell suitable for a Steam candidate build with production window behavior, fullscreen/window controls, local save persistence, and clean exit handling.
- Document how to build and smoke-test a Windows release candidate before SteamPipe upload.
- Preserve future Unity, Babylon, Rapier, or real-physics replacement options by keeping gameplay and asset logic outside the Electron shell.

**Non-Goals:**

- Do not integrate Steamworks SDK in this change.
- Do not implement Steam achievements, Steam Cloud, Steam overlay, or Steam Input yet.
- Do not upload builds to SteamPipe or configure real Steam AppID/depot credentials.
- Do not create final store capsule art, trailers, legal policies, or pricing setup.
- Do not introduce real-money payments or real-world prize redemption into the Steam build.

## Decisions

### Use Vite and local npm dependencies for the Web build

Use a local bundler path, preferably Vite, and install Three.js from npm. This removes runtime dependency on `unpkg.com`, allows predictable asset inclusion, and gives Electron a stable local output directory such as `dist-web`.

Alternatives considered:

- Keep import maps and vendor Three.js manually: smaller migration, but easier to miss addons and harder to maintain.
- Keep CDN for Steam: simplest, but unacceptable for offline and review reliability.

### Make Electron load dev server in development and built files in production

Electron should load a local development server URL only in development, and load the bundled local HTML file when packaged. This keeps iteration fast while ensuring packaged behavior matches Steam expectations.

Alternatives considered:

- Always load `index.html` from the repo root: simple, but does not validate the built artifact Steam will receive.
- Always require a dev server: poor packaged-app fit and not review-safe.

### Keep desktop shell state separate from core gameplay state

Window state, fullscreen preference, local save data, and exit handling should live in Electron/platform-adapter code or a small storage abstraction. Core gameplay modules should remain reusable and should not import Electron APIs.

Alternatives considered:

- Put Electron-specific persistence directly in `src/app.js`: fast, but makes future Web, Android, iOS, and Unity paths harder.
- Use Steam Cloud immediately: desirable later, but premature before local save format and Steam AppID are stable.

### Treat the first Steam build as Windows-first

The first implementation should validate Windows x64 packaging because the current development environment and existing scripts already target Windows. macOS and Linux packaging can stay documented but not considered release-blocking for this change.

Alternatives considered:

- Build all desktop platforms now: higher coverage, but introduces signing/notarization and host OS constraints too early.

### Keep commercial compliance out of engineering assumptions

The Steam candidate build should avoid implying real-money recharge or real-world redemption unless legal/commercial documents are ready. If needed, copy can be adjusted to frame coins as local game credits for the Steam version.

Alternatives considered:

- Preserve all current monetization wording unchanged: minimal work, but increases store review and regional compliance risk.

## Risks / Trade-offs

- **Bundler migration breaks module paths** -> Validate both browser build and Electron packaged build; keep imports explicit and avoid broad rewrites.
- **Packaged app works online but fails offline** -> Add an offline smoke test that blocks release if Three.js or assets are requested from remote origins.
- **Electron storage diverges from Web behavior** -> Create a small storage boundary and keep stored data shape simple enough for Web/local/Electron reuse.
- **Windows code signing remains disabled** -> Accept for internal candidate builds, but document that public release should add signing before broad distribution.
- **Steam compliance risk around coins/recharge/prizes** -> Keep real-money and physical redemption out of this change, and flag the topic for product/legal review before store submission.

## Migration Plan

1. Add the local Web build path and replace CDN imports with bundled dependencies.
2. Update Electron to support dev/build loading modes and production-safe window behavior.
3. Add local save persistence through a platform boundary.
4. Update package scripts and electron-builder files list for the new build output.
5. Build and run the Windows unpacked artifact.
6. Smoke-test launch, 3D rendering, controls, save persistence, fullscreen/window behavior, exit flow, and offline runtime.

Rollback strategy: keep the static browser path functional while migrating. If the Electron build path breaks, revert package scripts and Electron loading to the previous direct `index.html` mode while retaining core gameplay files.

## Open Questions

- Should the Steam version hide or rename recharge-related UI until real monetization policy is decided?
- Should local save data include only settings/progress, or also full prize pool state?
- Should Steam Input/gamepad support be part of the first Steam candidate or a follow-up change?
- What AppID/depot IDs will be used once Steamworks setup begins?
