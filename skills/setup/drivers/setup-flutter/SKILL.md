---
name: setup-flutter
description: Prepare and verify appium-flutter-driver for Flutter widget automation on Android, iOS, native macOS or Windows, and Flutter web in desktop Chrome or Windows Edge. Use for Flutter driver installation and target prerequisites. Do not use for Flutter Integration Driver or existing runtime failures.
metadata:
  renma.id: skill.setup-flutter
  renma.title: Flutter Driver Setup Workflow
  renma.owner: appium
  renma.tags: '["setup","flutter","mobile","desktop","web"]'
  renma.requires-context: '["contexts/tools/appium/setup-basics.md","contexts/tools/appium/setup/references/flutter/flutter-decision-logic.md"]'
  renma.optional-context: '["contexts/tools/appium/setup/profiles/global-appium.md","contexts/tools/appium/setup/profiles/local-npx.md","contexts/tools/appium/setup/references/server-smoke.md"]'
  renma.security-profile: appium-local-workflows
---

# Flutter Driver Setup Workflow

## Required inputs

Identify the Appium host, selected command mode, target and available test
build or URL. Choose one `--target` value per run. For example, use `windows`
for a Flutter Windows executable and `edge` for a Flutter web app in Edge.

- Mobile apps use `android` or `ios`.
- Native desktop apps use `macos` or `windows`.
- Desktop web uses `chrome` on macOS, Windows or Linux, or `edge` on Windows.

## Do not use for

Exclude Flutter Integration Driver, native Linux apps, Safari and Firefox.
For release-only mobile builds, explain the accessibility route through
UiAutomator2 or XCUITest. Confirm intent before switching drivers.

## Workflow

1. Load setup basics, the Flutter decision reference and the global command
   profile. For explicit local mode use the local npx profile instead and add
   `--appium-mode local` to both helper commands from the project root.
2. Verify host and package compatibility. Run
   `node tools/appium/setup/scripts/check-flutter-env.mjs --target <target> --format summary --report auto`.
   Follow the first action and rerun after each fix. On mobile require
   successful doctor evidence with `0 required fixes needed`. Desktop and web
   use the target checks in the decision reference because doctor covers mobile.
3. Verify the test build uses the Flutter SDK's `flutter_driver` dev dependency
   and calls `enableFlutterDriverExtension()` before `runApp()` in its test
   entry point. Follow the selected reference section for build mode, device,
   desktop attach or browser prerequisites. Use `appium:automationName` set
   to `Flutter` for every target.
4. After the environment helper passes, run
   `node tools/appium/setup/scripts/smoke-appium-server.mjs --driver flutter --report auto`.
   Consult the server smoke reference if it fails.

## Safety and approval

Ask before modifying app code, replacing packages, installing browsers or
optional tools, or changing host permissions. Keep instrumentation out of
production builds. Preserve loopback and executable trust restrictions.
Never include the VM Service URL in reports, logs or shell history.
Report the connection status instead.

## Completion criteria

Require both helper summaries to pass. Report host, target, versions, doctor
evidence or mobile-only scope, server status, listed Flutter driver and cleanup.
Report target readiness separately with build and connection evidence.
If the build, device or endpoint is missing, identify the blocker. Server
startup alone cannot establish a working Flutter widget session.
