# Unity Bridge

This folder contains generated JSON used by the future Unity physics prototype.

Regenerate files from the current JavaScript source of truth:

```bash
npm run export:unity-config
```

Validate the generated configuration:

```bash
npm run validate:unity-config
```

Generated files:

- `claw-arena-config.json`: game, prize, machine, probability, reward, and collection data for Unity import.
- `grab-result-examples.json`: example engine-neutral grab results for successful grab, lift drop, carry drop, and miss impact.

The data in this folder must remain plain JSON and must not include Three.js objects, DOM nodes, browser storage handles, or Electron APIs.
