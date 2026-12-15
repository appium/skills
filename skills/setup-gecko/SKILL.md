---
name: setup-gecko
description: Prepare and verify Appium Gecko for Firefox desktop automation by validating Node/Appium, Firefox prerequisites, driver installation, optional GeckoDriver availability, doctor support, and server smoke evidence. Use after the setup Skill selects Gecko. Do not use for an existing Gecko runtime failure after prerequisites pass.
metadata:
  renma.id: skill.setup-gecko
  renma.title: Gecko Setup Workflow
  renma.owner: appium
  renma.tags: '["setup","gecko","firefox","desktop-browser"]'
  renma.requires-context: '["contexts/tools/appium/setup/profiles/gecko.md","contexts/tools/appium/setup-basics.md","contexts/browser/firefox/prereqs.md"]'
  renma.optional-context: '["contexts/tools/appium/setup/profiles/global-appium.md","contexts/tools/appium/setup/profiles/local-npx.md","contexts/platform/linux/profile.md","contexts/platform/macos/profile.md","contexts/platform/windows/profile.md","contexts/tools/appium/setup/examples/gecko.md","contexts/tools/appium/capabilities.md","contexts/tools/appium/setup/references/gecko/gecko-decision-logic.md","contexts/tools/appium/setup/references/gecko/gecko-driver-validation.md","contexts/tools/appium/setup/references/server-smoke.md"]'
  renma.security-profile: appium-local-workflows
---

# Gecko Setup Workflow

## Routing

Prepare only the Appium Gecko route for Firefox desktop browsers. Use
driver-specific official guidance for an existing runtime failure after setup
passes.

## Required inputs

Confirm the Firefox channel or executable when non-default, global `appium`
mode or explicitly requested local `npx appium` mode, host OS, and permissions
for browser or package-manager changes.

## Workflow

1. Load the selected command profile (global by default) and setup basics.
   Also load the Gecko profile and Firefox prerequisites.
   For explicit local mode, add `--appium-mode local` to both helpers.
2. Run `node tools/appium/setup/scripts/check-gecko-env.mjs --format summary --report auto`.
   If blocked, use the report's `nextActions` and `recheck` as described in
   setup basics. Read the driver decision logic before changes.
3. Require `summary.requiredOk: true`. Reuse `doctorEvidence` when supported.
   If `summary.doctorSupported: false`, record `not-supported` and retain
   the installation, listing, browser, and smoke checks.
4. Run `node tools/appium/setup/scripts/smoke-appium-server.mjs --driver gecko --report auto`.
   Require `summary.requiredOk: true` for readiness, driver evidence, and cleanup.
   Read the shared server smoke reference only if this check fails.

## Gecko setup safety and approval constraints

- Ask before privileged package-manager commands or browser installation.
- Install an optional Firefox channel only when explicitly requested;
  otherwise use an existing supported Firefox installation or report it
  missing.
- Preserve the selected command mode and working Firefox and driver
  installations.

## Completion criteria

- Appium succeeds in the selected command mode with major version `>= 3`.
- The installed driver list includes `gecko`.
- At least one supported Firefox browser is available.
- Doctor reports `0 required fixes needed` when supported; otherwise the
  install, list, Firefox, and smoke gates pass.
- `/status` succeeds and logs list `gecko`.

## Evidence boundary

Report Appium and driver versions, Firefox executable and channel, helper and
doctor summaries, `/status`, server driver evidence, and cleanup.

## Self-Improvement Prompt

Before the final response, report any missing, ambiguous, outdated, or
retry-causing Gecko setup instruction with its asset path and proposed wording.
Leave unrelated assets unchanged.
