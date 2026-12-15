---
name: setup-mac2
description: Prepare and verify Appium Mac2 for native macOS automation by validating Node/Appium, macOS and Xcode tooling, driver installation, doctor output, privacy authorization boundaries, and server smoke evidence. Use after the setup Skill selects Mac2. Do not use for an existing Mac2 runtime failure after prerequisites pass.
metadata:
  renma.id: skill.setup-mac2
  renma.title: Mac2 Setup Workflow
  renma.owner: appium
  renma.tags: '["setup","mac2","macos"]'
  renma.requires-context: '["contexts/platform/macos/profile.md","contexts/tools/appium/setup/profiles/mac2.md","contexts/tools/appium/setup-basics.md","contexts/platform/macos/xcode-command-line-tools.md"]'
  renma.optional-context: '["contexts/tools/appium/setup/profiles/global-appium.md","contexts/tools/appium/setup/profiles/local-npx.md","contexts/tools/appium/setup/examples/mac2.md","contexts/tools/appium/capabilities.md","contexts/tools/appium/setup/references/mac2/mac2-decision-logic.md","contexts/tools/appium/setup/references/mac2/mac2-driver-doctor.md","contexts/tools/appium/setup/references/server-smoke.md"]'
  renma.security-profile: appium-local-workflows
---

# Mac2 Setup Workflow

## Routing

Prepare only the Appium Mac2 route on macOS. Use driver-specific official
guidance for an existing runtime failure after setup passes.

## Required inputs

Confirm macOS as the host and target, global `appium` mode or explicitly
requested local `npx appium` mode, Xcode tooling state, permissions, and any
required privacy authorization state.

## Workflow

1. Load the selected command profile (global by default) and setup basics.
   Also load the macOS and Mac2 profiles and Xcode command-line tools.
   For explicit local mode, add `--appium-mode local` to both helpers.
2. Run `node tools/appium/setup/scripts/check-mac2-env.mjs --format summary --report auto`.
   If blocked, use the report's `nextActions` and `recheck` as described in
   setup basics. Read the driver decision logic before changes.
3. Require `summary.requiredOk: true` and reuse successful `doctorEvidence`.
4. Run `node tools/appium/setup/scripts/smoke-appium-server.mjs --driver mac2 --report auto`.
   Require `summary.requiredOk: true` for readiness, driver evidence, and cleanup.
   Read the shared server smoke reference only if this check fails.

## Mac2 setup safety and approval constraints

- Require macOS.
- Ask before privileged commands, Xcode license or first-launch changes, or
  privacy-setting changes.
- Preserve the selected command mode and working Xcode and driver
  installations.

## Completion criteria

- `xcodebuild -version` and `xcode-select -p` succeed.
- Xcode license and first-launch requirements are handled.
- Appium succeeds in the selected command mode and the installed list includes
  `mac2`.
- `appium driver doctor mac2` reports `0 required fixes needed`.
- Required privacy permissions are user-approved when session startup needs
  them.
- `/status` succeeds and logs list `mac2`.

## Evidence boundary

Report Xcode tooling, Appium and driver versions, helper and doctor summaries,
privacy authorization blockers, `/status`, server driver evidence, and cleanup.

## Self-Improvement Prompt

Before the final response, report any missing, ambiguous, outdated, or
retry-causing Mac2 setup instruction with its asset path and proposed wording.
Leave unrelated assets unchanged.
