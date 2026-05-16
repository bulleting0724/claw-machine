## ADDED Requirements

### Requirement: Local Runtime Bundle
The system SHALL provide a release build path where all runtime JavaScript, Three.js modules, styles, and first-party assets required by the playable desktop app are loaded from packaged local files rather than remote CDN URLs.

#### Scenario: Packaged app runs without CDN
- **WHEN** the Windows desktop package is launched without internet access
- **THEN** the 3D scene SHALL render and the game SHALL remain playable without requesting `unpkg.com` or any other remote runtime dependency

#### Scenario: Browser development remains available
- **WHEN** a developer runs the Web development command
- **THEN** the game SHALL load with local npm dependencies and preserve the existing gameplay behavior

### Requirement: Electron Release Shell
The system SHALL provide an Electron desktop shell that loads the local built app in packaged mode and supports production-safe desktop behavior.

#### Scenario: Packaged mode loads built files
- **WHEN** the Electron app is packaged for Windows
- **THEN** it SHALL load the built local app entry instead of the repository source `index.html`

#### Scenario: Development mode remains fast
- **WHEN** the Electron app is started in development mode
- **THEN** it SHALL load the local development build flow and keep developer diagnostics available

#### Scenario: Desktop window controls work
- **WHEN** the player uses the Steam candidate build
- **THEN** the app SHALL support fullscreen or windowed operation, remember the last useful window state, and exit cleanly without leaving background processes

### Requirement: Local Player Persistence
The system SHALL persist local player-facing state needed for a desktop session without coupling core gameplay modules to Electron APIs.

#### Scenario: Settings persist after restart
- **WHEN** the player changes supported local settings such as language, window mode, or display preference and restarts the app
- **THEN** those settings SHALL be restored

#### Scenario: Game progress can be restored locally
- **WHEN** the player earns collection progress or point/coin progress and restarts the app
- **THEN** the Steam candidate build SHALL restore that local progress from a platform storage boundary

### Requirement: Steam Candidate Validation
The system SHALL document and support repeatable validation for a Windows Steam candidate build before SteamPipe upload.

#### Scenario: Release candidate can be built
- **WHEN** a developer runs the documented Windows release-candidate command
- **THEN** the build artifacts SHALL include a runnable Claw Arena desktop executable

#### Scenario: Candidate smoke test is documented
- **WHEN** a developer prepares the build for Steam review
- **THEN** the documentation SHALL list smoke-test checks for launch, 3D rendering, input, fullscreen/window behavior, local persistence, exit behavior, and offline resource loading

### Requirement: Steam Scope Boundary
The system SHALL keep Steamworks SDK integration, SteamPipe credentials, achievements, Steam Cloud, final store assets, and real-money or physical-prize commerce out of the first Steam-ready local build change.

#### Scenario: Steamworks features are deferred
- **WHEN** this change is implemented
- **THEN** it SHALL produce a local Steam candidate build foundation without requiring Steam AppID, Steamworks SDK, depot credentials, achievements, or Steam Cloud integration

#### Scenario: Commercial compliance remains explicit
- **WHEN** the Steam candidate build is prepared
- **THEN** any real-money recharge or physical-prize redemption behavior SHALL be treated as out of scope until product/legal decisions are captured in a later change
