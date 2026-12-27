---
name: appium-app-inspection
description: Inspect a local APK, APKS, AAB, IPA or iOS app bundle before installation. Identify launch metadata, target compatibility and candidate Appium capabilities. Use live UI inspection for elements on a running screen.
metadata:
  renma.id: skill.appium-app-inspection
  renma.published-entrypoint: "true"
  renma.title: Appium App Inspection
  renma.owner: appium
  renma.tags: '["utilities","app-inspection"]'
  renma.optional-context: '["contexts/tools/appium/utilities/android-package.md","contexts/tools/appium/utilities/ios-package.md","contexts/tools/appium/capabilities.md"]'
  renma.security-profile: appium-local-workflows
---

# Appium App Inspection

## Inputs and safety

Identify the supplied artifact, intended driver and optional target OS, ABI
and device type. Work locally and read-only. Do not run app binaries, install
packages or upload archives. For ambiguous paths or multiple candidate apps,
resolve which one the user intends before selecting a launch target.

## Workflow

1. Inspect the artifact using only the matching platform guide.
   - APK, APKS or AAB → `contexts/tools/appium/utilities/android-package.md`
   - IPA or iOS simulator/device bundle → `contexts/tools/appium/utilities/ios-package.md`
2. Compare declared requirements with the specified target. If no target
   was supplied, describe matching device classes. If comparison against
   connected devices was requested, use the selected serial with
   `adb -s <serial> shell getprop ro.product.cpu.abilist` and
   `adb -s <serial> shell getprop ro.build.version.sdk`, or compare the
   selected Xcode destination and runtime using `xcrun simctl list devices available`
   for simulators or `xcrun devicectl list devices` for devices.
3. When proposing capabilities, load `contexts/tools/appium/capabilities.md`.
   Use `appium:app` only for an installable artifact accessible to the
   server. For an already installed app use the confirmed Android package
   and activity or iOS bundle ID. Label illustrative paths and unknowns.

## Result

Report artifact type, identity, launch target, minimum OS, platform,
architectures and signing evidence where available. Mark each target
incompatible on a hard mismatch, unknown on missing required evidence, or
a candidate with the checks that support it. Separate static compatibility
from verified installation and session readiness. Omit identifiers,
certificate subjects, local paths and provisioning details from shared output.

## Self-Improvement Prompt

Report any missing or ambiguous step with the affected asset path and proposed wording.
