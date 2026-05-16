## 1. Build Pipeline And Dependencies

- [ ] 1.1 Add a local Web build pipeline, including npm scripts for Web development, Web production build, Electron development, and Windows release candidate packaging.
- [ ] 1.2 Replace CDN-based Three.js imports with local npm `three` imports that are bundled into the Web build output.
- [ ] 1.3 Update build output structure and electron-builder file inclusion so packaged Electron uses the built local app files.
- [ ] 1.4 Verify the browser development flow still runs and renders the 3D scene with local dependencies.

## 2. Electron Release Shell

- [ ] 2.1 Update Electron startup so development mode loads the local development flow and packaged mode loads the built local app entry.
- [ ] 2.2 Add production-safe window behavior, including disabled DevTools in packaged mode, clean external-link handling, and clean process exit.
- [ ] 2.3 Add fullscreen/window mode support and persist the last useful window state.
- [ ] 2.4 Add release metadata placeholders for app icon and Windows packaging configuration without requiring code signing in this first candidate.

## 3. Local Persistence

- [ ] 3.1 Introduce a platform storage boundary that works in browser development and Electron packaged mode without importing Electron APIs into core gameplay modules.
- [ ] 3.2 Persist and restore language/settings state through the storage boundary.
- [ ] 3.3 Persist and restore player progress needed for the Steam candidate, including balance, points, and collection progress.
- [ ] 3.4 Add reset or recovery handling for invalid local save data.

## 4. Steam Candidate Product Fit

- [ ] 4.1 Review recharge, coin, point, and collection copy for Steam candidate suitability and avoid implying real-money or physical-prize redemption in this change.
- [ ] 4.2 Keep gameplay probability, reward, prize, and asset descriptor logic unchanged unless required for persistence integration.
- [ ] 4.3 Update `PRODUCT.md` to describe the Steam-ready PC build behavior and boundaries.
- [ ] 4.4 Update `docs/electron-pc-packaging.md` and `docs/publishing-steam.md` with the new local build, Windows candidate packaging, and offline validation flow.

## 5. Validation

- [ ] 5.1 Run JavaScript syntax checks for changed app, core, adapter, and Electron files.
- [ ] 5.2 Build the local Web production output and confirm no runtime CDN references remain in packaged entry files.
- [ ] 5.3 Run the Electron development flow and confirm launch, 3D rendering, controls, and persistence.
- [ ] 5.4 Build the Windows unpacked release candidate and launch the generated executable.
- [ ] 5.5 Smoke-test the candidate for launch, 3D rendering, direction/grab input, fullscreen/window behavior, local persistence after restart, exit behavior, and offline resource loading.
- [ ] 5.6 Record implementation details and validation results in `.agents/TASKS.md`.
