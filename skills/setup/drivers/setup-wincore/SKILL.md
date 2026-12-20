---
name: setup-wincore
description: Prepare and verify Appium WinCore for native Windows desktop applications, including Win32, WPF, WinForms and UWP. Use for first-time setup or prerequisite checks. Exclude desktop browser setup, legacy WinAppDriver setup and existing runtime failures.
metadata:
  renma.id: skill.setup-wincore
  renma.title: WinCore Setup Workflow
  renma.owner: appium
  renma.tags: '["setup","wincore","windows"]'
  renma.requires-context: '["contexts/tools/appium/setup-basics.md"]'
  renma.optional-context: '["contexts/tools/appium/setup/profiles/global-appium.md","contexts/tools/appium/setup/profiles/local-npx.md","contexts/tools/appium/setup/references/wincore/wincore-decision-logic.md","contexts/tools/appium/setup/references/server-smoke.md"]'
  renma.security-profile: appium-local-workflows
---

# WinCore Setup Workflow

## Do not use for

Route desktop Edge setup to Chromium. Exclude legacy WinAppDriver installation
and existing application session failures.

## Required inputs and safety

Confirm the Windows host running both Appium and the target application,
the target desktop app and the selected command mode. Stop on other hosts,
including WSL. Confirm an interactive, unlocked desktop is available for
automation. Never change lock policies, elevate privileges or launch a target
app as part of the server check. Ask before replacing working installations
or changing project dependencies. WinCore runs without WinAppDriver.

## Workflow

1. Load setup basics and the global Appium profile by default. For explicitly
   requested local execution, load the local npx profile instead and append
   `--appium-mode local` to both helpers from the project root.
2. Verify Node and npm against the selected Appium and WinCore package engines.
   Run `node tools/appium/setup/scripts/check-wincore-env.mjs --format summary --report auto`.
   Follow the first reported action and its context when blocked. Recheck after
   each fix. For installation or compatibility questions load the WinCore decision reference.
3. Require `summary.requiredOk` and verify doctor evidence of
   `0 required fixes needed` unless `summary.doctorSupported` is false.
   Record unsupported checks explicitly. Optional warnings do not block setup.
4. Run `node tools/appium/setup/scripts/smoke-appium-server.mjs --driver wincore --report auto`.
   Load the server smoke reference on failure.

## Completion criteria and evidence

Report the Windows host and desktop availability, command mode, Node, Appium
and installed WinCore versions, doctor result and any remaining blockers.
Require both helpers to pass, including successful `/status`, evidence of
`wincore` in the available drivers and cleanup of the temporary server.
Distinguish server readiness from a verified application session.
