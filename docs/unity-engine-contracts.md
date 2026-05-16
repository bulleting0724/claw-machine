# Unity Engine Contracts

This document defines the first engine-neutral bridge between the current JavaScript gameplay model and a future Unity 3D physics prototype.

## Contract Version

`unity-physics-migration.v1`

The version appears in exported JSON and example result files. Unity importers should reject unknown versions until a migration step updates this document.

## Configuration Export

Generate shared configuration with:

```bash
npm run export:unity-config
```

The command writes:

```text
unity-bridge/claw-arena-config.json
unity-bridge/grab-result-examples.json
```

Validate the generated config with:

```bash
npm run validate:unity-config
```

## Config Shape

```text
UnityBridgeConfig
- schemaVersion
- gameplay
  - playCost
  - prizeCount
  - prizeStackLayers
  - moveStep
  - playArea
  - exitBoardPosition
- probability
- reward
- machine
  - cabinet
  - claw
  - exit
  - physics
  - softPile
- prizeTypes[]
- initialPrizes[]
- collectionGoals[]
```

The exported data must stay plain JSON. It must not contain Three.js meshes, materials, DOM nodes, browser storage, functions, or Electron APIs.

## Prize Type Fields Required By Unity

```text
kind
visualType
shape
material
color
size
weightClass
slipperiness
shapeStability
displayType
collectionSet
collectionGoalId
pointValue
duplicatePointValue
accessory
referenceImage
```

Unity should map these fields to prefabs, colliders, physic materials, and visual materials. The fields are not engine objects.

## Initial Prize Fields

```text
id
kind
visualType
shape
size
weightClass
slipperiness
shapeStability
catchRadius
stackLayer
compression
pileHeight
supportIds
restingTilt
floatAmount
position
caught
```

`position` uses board coordinates. Unity must map board coordinates into world coordinates through a Unity-side adapter that mirrors `machine.cabinet.boardMapping`.

## GrabResult Shape

```text
GrabResult
- success
- prizeId
- prizeKind
- closePosition
- contactPoints[]
- gripQuality
- aimQuality
- dropped
- dropStage
- dropPosition
- impactedPrizes[]
- finalPrizeStates[]
```

`dropStage` is one of:

```text
null
lift
carry
```

## Settlement Mapping

Current core settlement needs:

```text
outcome
target prize
aimQuality
gripStability / gripQuality
distanceFactor or transport progress
drop stage
drop position
impacted prize positions
final prize states
```

Unity may compute physical contact and impact details, but reward and collection logic should remain aligned with the current core model until a later design explicitly changes ownership.

## Current Three.js Mapping

The current Three.js `SceneAdapter.playGrab` result can be mapped into the Unity contract without changing reward settlement:

```text
scene result success        -> GrabResult.success
scene result prizeId        -> GrabResult.prizeId
roundContext.targetKind     -> GrabResult.prizeKind
roundContext.closePosition  -> GrabResult.closePosition
roundContext.aimQuality     -> GrabResult.aimQuality
roundContext.gripStability  -> GrabResult.gripQuality
scene result dropped        -> GrabResult.dropped
scene result dropStage      -> GrabResult.dropStage
scene result dropPosition   -> GrabResult.dropPosition
dropImpactPositions         -> GrabResult.impactedPrizes
missImpactPositions         -> GrabResult.impactedPrizes
syncPrizeBoardState inputs  -> GrabResult.finalPrizeStates
```

The only field that Three.js currently approximates visually rather than physically is `contactPoints`. For the reference client this can be derived from the active grip profile and rendered contact marks. Unity should later produce this from actual collider contacts or joint anchors.

## Example Results

`unity-bridge/grab-result-examples.json` includes examples for:

- Successful grab.
- Lift drop.
- Carry drop.
- Miss with impact feedback.

These examples are not gameplay recordings. They are schema examples for Unity import/export work and contract tests.
