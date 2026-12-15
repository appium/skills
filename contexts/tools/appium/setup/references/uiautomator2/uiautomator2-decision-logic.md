---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.references.uiautomator2.uiautomator2-decision-logic
name: "uiautomator2-decision-logic"
description: "UiAutomator2 setup triggers, dependency order, optional boundaries, and pass/fail gates"

---

# uiautomator2-decision-logic

## Decision Logic

- If host OS is not macOS, Linux, or Windows: stop.
- Run `contexts/tools/appium/setup-basics.md`, then `contexts/platform/android/emulator-setup.md`, before driver-specific steps.
- Use global npm/Appium unless the user explicitly asks for `npx appium`.
- If Appium is missing, follow the selected command profile and Appium version policy. Never fall back to global Appium in local mode.
- If the `uiautomator2` driver is not installed: install it with Appium CLI.
- If install returns "already installed": ignore that condition and continue.
- If doctor reports required fixes: resolve each required item, then re-run the deterministic check.
- Optional FFmpeg, bundletool, GStreamer, and screen-streaming warnings are non-blocking unless requested.

## Deterministic Check

Use `node tools/appium/setup/scripts/check-uiautomator2-env.mjs --format summary --report auto` for read-only status. Treat `summary.requiredOk` as the pass gate. If `summary.needsUnsandboxedAppiumHome` is true, rerun outside the managed sandbox before deciding the driver is missing.
