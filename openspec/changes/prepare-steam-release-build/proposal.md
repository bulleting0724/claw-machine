## Why

Claw Arena can already run as a Web app and has a basic Electron wrapper, but it is not yet suitable for Steam review because the packaged client still depends on remote CDN resources and lacks several PC release behaviors. This change prepares a Steam-ready desktop build foundation before any SteamPipe upload or store review work begins.

## What Changes

- Add a local build pipeline so Three.js and related runtime code are bundled into the application instead of loaded from `unpkg.com`.
- Update the Electron shell to load built local assets in packaged mode while preserving a practical development flow.
- Add PC release behaviors expected for a Steam candidate build, including production-safe window behavior, fullscreen/window controls, window state persistence, exit handling, and local save persistence.
- Add Steam packaging documentation and validation steps for building and smoke-testing a Windows release candidate.
- Keep gameplay, probability, prize, reward, and asset descriptors engine-neutral so the Steam packaging path does not block future Unity or real physics replacement.
- Defer Steamworks SDK integration, achievements, Steam Cloud, store assets, legal review, and SteamPipe upload scripts until a later change after the local PC build is reliable.

## Capabilities

### New Capabilities

- `steam-release-build`: Covers creating and validating a Steam-ready local PC build that runs without CDN dependencies and has the minimum desktop shell behaviors needed before Steamworks upload.

### Modified Capabilities

- None.

## Impact

- Affects `package.json`, package lock files, Electron configuration, HTML/module loading, and release documentation.
- May introduce a local bundler dependency such as Vite and local `three` package usage.
- Requires the packaged app to include all runtime assets needed for the 3D scene.
- Requires validation across Web development mode and packaged Electron mode, with Windows as the first target.
