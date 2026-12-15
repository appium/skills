---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.references.server-smoke
name: "server-smoke"
description: "Verify Appium server readiness, driver availability, cleanup, and Chromium session options"
---

# Appium server smoke check

Use the selected Skill's smoke command after its prerequisite and doctor checks.
The helper binds to loopback, chooses a free port if 4723 is occupied, checks
`/status` and the selected driver in its own logs, and stops its process tree.
Require `summary.requiredOk: true`. On failure, use `diagnosticsPath` to inspect
the failed check before retrying. Preserve the selected command mode.

## Chromium only

The helper also calls `tools/appium/setup/scripts/smoke-chromium-session.mjs`
to create and delete one browser session. Pass `--browser edge`,
`--browser-binary <path>`, or `--driver-executable <path>` when needed.
Downloads remain disabled unless `--allow-driver-download` is explicitly
approved. Require `summary.sessionRequiredOk: true` as well as server cleanup.

If session creation rejects the executable's SHA-256 checksum, select an
official browser-driver build compatible with the browser and listed in the
installed driver's checksum data. Retry the smoke check with that executable.
