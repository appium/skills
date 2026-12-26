# Appium Agent Skills

This repository contains AI Agent skills for Appium automation, including environment setup, real-device configuration, and troubleshooting common failures.

Appium Skills is repository-first. Each `SKILL.md` is a focused workflow entry point that owns its selection boundary, inputs, workflow outline, safety rules, loading instructions, and completion criteria. Shared knowledge remains in top-level `contexts/`, and deterministic checks remain in top-level `tools/`, so multiple Skills can reuse them without duplicating procedures.

Fine-grained Context Assets are intentional when they represent independently selectable platform, driver, validation, security, or troubleshooting concerns. Generated inventories and validation reports are projections of this architecture, not sources of domain guidance.

Each workflow includes or delegates to a self-improvement prompt in the loaded context, reference, or procedure. After use, note missing, ambiguous, outdated, or retry-causing instructions and propose a focused update to the asset that owns the affected guidance.

## Available Skills

Skills are grouped by workflow. Start at [setup](skills/setup/SKILL.md) for
driver or integration selection. Each directory under `skills/setup/drivers/` contains an
independently callable Skill. Configuration, troubleshooting, utilities and
development have their own groups.

When migrating from the flat layout, update file paths using the table below.
Skill names and invocation prompts are unchanged. For clients that scan only
one level, register individual Skill directories and keep the repository root
available for shared references and tools.

| Skill | Description |
|---|---|
| [setup](skills/setup/SKILL.md) | Selects Appium MCP or driver setup workflows |
| [appium-automation](skills/automation/appium-automation/SKILL.md) | Performs a bounded mobile task and checks the resulting UI state |
| [setup-appium-mcp](skills/setup/integrations/setup-appium-mcp/SKILL.md) | Configures Appium MCP on Windows, macOS or Linux and verifies tool discovery |
| [appium-inspect](skills/automation/appium-inspect/SKILL.md) | Compares locator candidates on the current screen and verifies match identity |
| [appium-test-authoring](skills/automation/appium-test-authoring/SKILL.md) | Turns a scenario or MCP walkthrough into a standalone Appium test and checks it in a fresh session |
| [android-cli](skills/utilities/android-cli/SKILL.md) | Bootstraps missing SDK tools or compares native UI with Android CLI on a separate test run |
| [appium-app-inspection](skills/utilities/appium-app-inspection/SKILL.md) | Checks mobile packages against a target without installing or launching them |
| [setup-uiautomator2](skills/setup/drivers/setup-uiautomator2/SKILL.md) | Prepares and verifies Appium UiAutomator2 and Android prerequisites |
| [setup-espresso](skills/setup/drivers/setup-espresso/SKILL.md) | Prepares and verifies Appium Espresso and Android prerequisites |
| [setup-flutter](skills/setup/drivers/setup-flutter/SKILL.md) | Prepares Appium Flutter Driver for Android, iOS, native macOS and Windows, and Flutter web in desktop Chrome or Windows Edge |
| [setup-chromium](skills/setup/drivers/setup-chromium/SKILL.md) | Prepares and verifies Appium Chromium and a desktop Chromium browser |
| [setup-gecko](skills/setup/drivers/setup-gecko/SKILL.md) | Prepares and verifies Appium Gecko and Firefox |
| [setup-mac2](skills/setup/drivers/setup-mac2/SKILL.md) | Prepares and verifies Appium Mac2 on macOS |
| [setup-safari](skills/setup/drivers/setup-safari/SKILL.md) | Prepares and verifies Appium Safari on macOS |
| [setup-wincore](skills/setup/drivers/setup-wincore/SKILL.md) | Prepares and verifies Appium WinCore for native Windows desktop apps |
| [setup-xcuitest](skills/setup/drivers/setup-xcuitest/SKILL.md) | Prepares and verifies shared Appium XCUITest prerequisites and continues to real-device configuration when applicable |
| [appium-session-validation](skills/automation/appium-session-validation/SKILL.md) | Verifies mobile session creation, app identity, element lookup and cleanup |
| [prepare-development-environment](skills/development/prepare-development-environment/SKILL.md) | Prepares this repository for local development and validation by checking Git, Node, npm, helper scripts, Skill structure, repository-local paths, and JavaScript syntax |
| [appium-log-analysis](skills/troubleshooting/appium-log-analysis/SKILL.md) | Traces a failing command across logs and separates the cause from cleanup errors |
| [appium-troubleshooting](skills/troubleshooting/appium-troubleshooting/SKILL.md) | Diagnoses implemented UiAutomator2 startup, transport, and locator failures, Espresso server-build, Compose, startup, subdriver, and locator failures, or XCUITest WDA, startup, device-state, and element-lookup failures, re-checking the smallest reproduction after each fix |
| [appium-flaky-test-analysis](skills/troubleshooting/appium-flaky-test-analysis/SKILL.md) | Compares intermittent failures against passing attempts and checks a focused change |
| [appium-webview-test-triage](skills/troubleshooting/appium-webview-test-triage/SKILL.md) | Traces a failed WebView step through redraws and pending results, with optional MCP snapshots |
| [appium-native-test-triage](skills/troubleshooting/appium-native-test-triage/SKILL.md) | Diagnoses native test failures and checks action order even when assertions pass |
| [xcuitest-real-device-config](skills/configuration/xcuitest-real-device-config/SKILL.md) | Continues from XCUITest setup to prepare a real iOS/tvOS device |

## Reliable Execution Notes

- Run selected Skills one at a time in the order stated by the owning Skill
  body and applicable handoff conditions; Renma declaration order is not
  execution order.
- If output appears incomplete, rerun only the affected step and collect logs from that step.
- Treat Appium doctor as the source of truth for pass/fail (`0 required fixes needed`).
- For FFmpeg-dependent capabilities, use `contexts/tools/ffmpeg/setup.md` only when explicitly requested.
- For bundletool-dependent capabilities, use `contexts/platform/android/bundletool.md` only when explicitly requested.
- For supported UiAutomator2, Espresso, or XCUITest startup, WDA, transport, device-state, or locator failures after setup is complete, use `appium-troubleshooting` in a single driver path.
- Repository authoring analyzers are maintainer-side tools and are not completion gates for Appium workflows.

## Future Work

Dedicated troubleshooting routes for Chromium, Gecko, Safari, and Mac2 are desirable but are not implemented selection targets yet. Add a driver profile, symptom-specific references, verification steps, and completion evidence before advertising any of these drivers in the troubleshooting Skill description.

## Agent Instructions

- See [AGENTS.md](AGENTS.md) for repository-level execution rules and skill entrypoint guidance.
- Use the selected `SKILL.md` and its routed `contexts/` assets for target-specific step order.
- Renma metadata and `renma.config.json` are retained for optional maintainer analysis; Renma is not required to run or complete any repository skill.

## Optional maintainer checks

Use Node.js 22.17 or later to run the pinned Renma version from this repository.

```sh
npm ci --ignore-scripts
npm run check:renma
```

This runs a strict scan using `renma.config.json`, then checks that setup and
WDA diagnostic guidance for simulated failures points to required or optional
contexts reachable from the corresponding Skill. The check includes transitive references
such as Android setup's Java instructions. It does not run Appium or contact devices.
