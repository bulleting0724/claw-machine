# Unity Project Plan

## Recommended Location

Use a sibling directory inside this repository:

```text
unity/ClawArenaPhysicsPrototype/
```

Keeping the Unity prototype in this repository makes it easier to version contract files and sample scenes with the current gameplay configuration. If the Unity project becomes large, it can later move to a separate repository while keeping the JSON bridge contract stable.

## Recommended Unity Version

Use a Unity LTS release with built-in PhysX support and Windows build support installed.

Recommended baseline:

```text
Unity 2022.3 LTS or newer LTS
```

The first prototype should use built-in Rigidbody, Collider, ConfigurableJoint, FixedJoint, SpringJoint, and PhysicMaterial features before evaluating external soft-body packages.

## First Runnable Unity Milestone

The first Unity milestone should be an editor play-mode scene, not a full game:

```text
Scene: PhysicsPrototype
- Cabinet floor
- Movable three-prong claw
- Exit zone
- Several capybara plush stand-ins
- Keyboard controls for move, lower, close, lift, carry, release
- Debug panel showing current prize id, contact count, grip quality, and drop stage
```

## Unity Environment Status

This repository does not currently include Unity project files. The next implementation step that creates a real Unity scene requires Unity Editor to be installed and available on the development machine.
