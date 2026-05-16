## ADDED Requirements

### Requirement: Runnable Migration Milestones
The migration SHALL be split into ordered phases where each phase produces a runnable deliverable or a verifiable executable artifact before the next phase begins.

#### Scenario: Phase completion has a playable artifact
- **WHEN** a migration phase is marked complete
- **THEN** it SHALL provide a runnable Web, Electron, Unity prototype, or Unity client artifact that can be launched and tested

#### Scenario: Existing client remains available
- **WHEN** Unity migration work is in progress
- **THEN** the existing Three.js client SHALL remain runnable until Unity reaches an explicit primary-client decision point

### Requirement: Engine-Neutral Contract
The system SHALL define engine-neutral configuration and result contracts that separate gameplay settlement from engine-specific rendering and physics.

#### Scenario: Shared configuration can be consumed by Unity
- **WHEN** prize, machine, play area, probability, or reward-relevant metadata is exported
- **THEN** Unity SHALL be able to consume it without depending on Three.js objects or browser DOM state

#### Scenario: Grab result can settle rewards
- **WHEN** Unity completes a grab attempt
- **THEN** it SHALL output an engine-neutral result containing success state, prize identity, contact data, drop stage, final prize position, and impacted prize data sufficient for existing reward and collection settlement

### Requirement: Unity Physics Prototype
The migration SHALL include a standalone Unity physics prototype before any full client replacement work begins.

#### Scenario: Prototype validates claw contact
- **WHEN** the Unity prototype performs a successful grab
- **THEN** the claw tips SHALL visibly contact or press into the prize with no obvious floating gap

#### Scenario: Prototype validates prize pile response
- **WHEN** a prize drops or rolls into nearby prizes
- **THEN** nearby prizes SHALL react through physics-driven collision, movement, compression approximation, or rebound feedback

#### Scenario: Prototype validates grab loop
- **WHEN** a tester runs the Unity prototype
- **THEN** they SHALL be able to move the claw, lower it, close it, lift a prize, carry it toward the exit, and observe either success or drop behavior

### Requirement: Unity Integration With Current Gameplay
The Unity path SHALL integrate with current gameplay rules before replacing the main client.

#### Scenario: Unity uses existing prize metadata
- **WHEN** Unity spawns prizes
- **THEN** it SHALL use shared prize descriptors for identity, size, weight, slipperiness, shape stability, collection identity, and visual type

#### Scenario: Unity physical output drives existing settlement
- **WHEN** Unity returns a grab result
- **THEN** existing probability, reward, point, coin, and collection settlement SHALL be reused or matched by contract tests

### Requirement: Primary Client Decision Gate
The migration SHALL include a decision gate before Unity replaces the current Three.js/Electron client as the primary PC/Steam client.

#### Scenario: Unity reaches feature parity gate
- **WHEN** Unity is proposed as the primary client
- **THEN** it SHALL demonstrate one complete playable loop with controls, claw physics, prize pile behavior, reward feedback, collection progress, local persistence expectations, and a PC build artifact

#### Scenario: Unity does not block current Steam work
- **WHEN** the current Electron Steam-ready build work is in progress
- **THEN** Unity migration SHALL NOT require pausing or discarding that build path

### Requirement: Documentation And Validation
The migration SHALL document phase goals, deliverables, validation checks, and rollback conditions.

#### Scenario: Phase validation is recorded
- **WHEN** a migration phase is completed
- **THEN** documentation SHALL record what was delivered, how to run it, what was validated, and whether the next phase is approved

#### Scenario: Rollback path remains explicit
- **WHEN** a Unity milestone fails to meet its validation criteria
- **THEN** the team SHALL be able to continue using the existing Three.js client while the Unity prototype is revised, paused, or archived
