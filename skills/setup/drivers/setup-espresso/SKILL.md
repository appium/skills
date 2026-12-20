---
name: setup-espresso
description: Prepare and verify Appium Espresso by validating Node/Appium, Android SDK and Java prerequisites, driver installation, doctor output, and server smoke evidence. Use after the setup Skill selects Espresso or appium-troubleshooting hands off an Espresso prerequisite or doctor failure. Do not use for an existing runtime failure after prerequisites pass.
metadata:
  renma.id: skill.setup-espresso
  renma.title: Espresso Setup Workflow
  renma.owner: appium
  renma.tags: '["setup","espresso","android"]'
  renma.requires-context: '["contexts/platform/android/profile.md","contexts/tools/appium/setup-basics.md","contexts/platform/android/emulator-setup.md"]'
  renma.optional-context: '["contexts/tools/appium/setup/profiles/global-appium.md","contexts/tools/appium/setup/profiles/local-npx.md","contexts/platform/linux/profile.md","contexts/platform/macos/profile.md","contexts/platform/windows/profile.md","contexts/tools/appium/setup/examples/espresso.md","contexts/tools/appium/capabilities.md","contexts/tools/ffmpeg/setup.md","contexts/platform/android/bundletool.md","contexts/tools/appium/setup/references/espresso/espresso-decision-logic.md","contexts/tools/appium/setup/references/espresso/espresso-driver-install.md","contexts/tools/appium/setup/references/espresso/espresso-doctor-validation.md","contexts/tools/appium/setup/references/server-smoke.md"]'
  renma.security-profile: appium-local-workflows
---

# Espresso Setup Workflow

## Routing

Use this Skill to prepare or repair Espresso prerequisites selected by
`skills/setup/SKILL.md` or handed off by
`skills/troubleshooting/appium-troubleshooting/SKILL.md`. After required setup checks pass,
route an existing Espresso session or command failure back to
`skills/troubleshooting/appium-troubleshooting/SKILL.md`. Load FFmpeg or bundletool only when
the user explicitly requested that capability.

## Required inputs

Confirm Android as the target, global `appium` mode or explicitly requested
local `npx appium` mode, host OS, device or emulator expectations, permissions,
and optional dependency requests.

## Workflow

1. Load the selected command profile (global by default) and setup basics.
   Also load the Android profile and emulator setup.
   For explicit local mode, add `--appium-mode local` to both helpers.
2. Run `node tools/appium/setup/scripts/check-espresso-env.mjs --format summary --report auto`.
   If blocked, follow the driver environment guidance in setup basics.
3. Verify `summary.requiredOk` is true and the Android inventory meets the
   target requirements. Reuse successful `doctorEvidence`.
4. Run `node tools/appium/setup/scripts/smoke-appium-server.mjs --driver espresso --report auto`.
   Require `summary.requiredOk: true` for readiness, driver evidence, and cleanup.
   Read the shared server smoke reference only if this check fails.

## Espresso setup safety and approval constraints

- Preserve the selected command mode and working Java, Android SDK, device,
  emulator, and Espresso installations.
- Ask before optional FFmpeg or bundletool setup, privileged commands, SDK
  license changes, Espresso build changes, or emulator creation that changes
  local state.

## Completion criteria

- Android environment completion criteria pass.
- Appium succeeds in the selected command mode.
- The installed driver list includes `espresso`.
- `appium driver doctor espresso` reports `0 required fixes needed`; optional
  warnings are non-blocking.
- `/status` succeeds, server logs list `espresso`, and the server
  started for verification has exited.

## Evidence boundary

Report Appium and Espresso versions, helper `requiredOk`, Android prerequisite
summary, doctor required/optional summary, `/status`, server driver evidence,
cleanup, and explicitly requested optional capability results.

## Self-Improvement Prompt

Before the final response, report any missing, ambiguous, outdated, or
retry-causing Espresso setup instruction with its asset path and proposed
wording. Leave unrelated assets unchanged.
