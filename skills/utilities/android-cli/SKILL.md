---
name: android-cli
description: Use Android CLI to bootstrap missing Android SDK command-line tools or independently reproduce a native UiAutomator2 locator or tap on a dedicated test target. Use when Android CLI is requested or a second view of a missing native element would help. Route full driver setup to setup-uiautomator2 or setup-espresso and WebView issues to appium-troubleshooting.
metadata:
  renma.id: skill.android-cli
  renma.published-entrypoint: "true"
  renma.title: Android CLI for Appium
  renma.owner: appium
  renma.tags: '["android","setup","diagnostics"]'
  renma.optional-context: '["contexts/platform/android/references/sdk-commandline-tools.md","contexts/platform/android/decision-logic.md","contexts/platform/android/cli-diagnostics.md"]'
  renma.security-profile: appium-local-workflows
---

# Android CLI for Appium

Confirm the host, intended SDK root and requested operation. Check
`android --no-metrics --version` and `android --no-metrics info` against
that root. Also look in the SDK's `cmdline-tools/latest/bin` if the CLI
is absent from PATH. A legacy `android` executable may lack these commands.
Ask before installing an optional CLI from the
[official distribution](https://developer.android.com/tools/agents/android-cli/download).

- **SDK bootstrap**. Load `contexts/platform/android/decision-logic.md` and
  `contexts/platform/android/references/sdk-commandline-tools.md`. Preserve a
  working installation. Confirm license approval before installing. Verify
  the package inventory and report the resolved SDK and remaining gaps.
  Return to the calling driver setup for device, doctor and smoke checks.
- **Native UI comparison**. Load `contexts/platform/android/cli-diagnostics.md`.
  Confirm the serial, test screen, target attribute and permission to run
  instrumentation. Use a dedicated target or separate runs. Preserve other
  sessions. Only perform a tap when requested.

Report the CLI version, operation, outcome and any remaining blocker. A CLI
match alone cannot close an Appium failure. Verify the original lookup in
Appium or report it as unverified. Redact device identifiers and app data.

## Self-Improvement Prompt

Report any missing step with the affected asset and a proposed correction.
