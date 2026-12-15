---
name: setup-safari
description: Prepare and verify Appium Safari on macOS by validating Node/Appium, Safari and safaridriver prerequisites, driver installation, optional doctor behavior, authorization boundaries, and server smoke evidence. Use after the setup Skill selects Safari. Do not use for an existing Safari runtime failure after prerequisites pass.
metadata:
  renma.id: skill.setup-safari
  renma.title: Safari Setup Workflow
  renma.owner: appium
  renma.tags: '["setup","safari","macos"]'
  renma.requires-context: '["contexts/platform/macos/profile.md","contexts/tools/appium/setup/profiles/safari.md","contexts/tools/appium/setup-basics.md","contexts/browser/safari/prereqs.md"]'
  renma.optional-context: '["contexts/tools/appium/setup/profiles/global-appium.md","contexts/tools/appium/setup/profiles/local-npx.md","contexts/tools/appium/setup/examples/safari.md","contexts/tools/appium/capabilities.md","contexts/tools/appium/setup/references/safari/safari-decision-logic.md","contexts/tools/appium/setup/references/safari/safari-driver-install.md","contexts/tools/appium/setup/references/server-smoke.md"]'
  renma.security-profile: appium-local-workflows
---

# Safari Setup Workflow

## Routing

Prepare only the Appium Safari route on macOS. Use driver-specific official
guidance for an existing runtime failure after setup passes.

## Required inputs

Confirm macOS as the host, desktop or simulator Safari target, global `appium`
mode or explicitly requested local `npx appium` mode, Safari automation state,
and permissions for authorization changes.

## Workflow

1. Load the selected command profile (global by default) and setup basics.
   Also load the macOS and Safari profiles and Safari prerequisites.
   For explicit local mode, add `--appium-mode local` to both helpers.
2. Run `node tools/appium/setup/scripts/check-safari-env.mjs --format summary --report auto`.
   If blocked, use the report's `nextActions` and `recheck` as described in
   setup basics. Read the driver decision logic before changes.
3. Require `summary.requiredOk: true`. Reuse `doctorEvidence` when supported.
   If `summary.doctorSupported: false`, record `not-supported` and retain
   the installation, listing, browser, and smoke checks.
4. Run `node tools/appium/setup/scripts/smoke-appium-server.mjs --driver safari --report auto`.
   Require `summary.requiredOk: true` for readiness, driver evidence, and cleanup.
   Read the shared server smoke reference only if this check fails.

## Safari setup safety and approval constraints

- Require macOS.
- Ask before privileged commands, browser installation, or enabling Safari
  automation.
- Preserve the selected command mode and working Safari and driver
  installations.

## Completion criteria

- `safaridriver --version` succeeds.
- Safari automation is enabled when needed and user-approved.
- Appium succeeds in the selected command mode and the installed list includes
  `safari`.
- Doctor reports `0 required fixes needed` when supported; unsupported doctor
  behavior is reported and does not replace install, list, or smoke gates.
- `/status` succeeds and logs list `safari`.

## Evidence boundary

Report macOS and Safari versions, `safaridriver` evidence, Appium and driver
versions, helper and doctor summaries, authorization blockers, `/status`,
server driver evidence, and cleanup.

## Self-Improvement Prompt

Before the final response, report any missing, ambiguous, outdated, or
retry-causing Safari setup instruction with its asset path and proposed
wording. Leave unrelated assets unchanged.
