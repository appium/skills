---
name: appium-session-validation
description: Validate a new UiAutomator2 or XCUITest session against a specific mobile app after setup. Use for a live smoke test with launch, source, screenshot and lookup evidence. Route installation to setup and existing failures to appium-troubleshooting.
metadata:
  renma.id: skill.appium-session-validation
  renma.published-entrypoint: "true"
  renma.title: Appium Session Validation
  renma.owner: appium
  renma.tags: '["automation","session-validation"]'
  renma.requires-context: '["contexts/tools/appium/capabilities.md","contexts/tools/appium/automation/mobile-session.md"]'
  renma.security-profile: appium-local-workflows
---

# Appium Session Validation

## Inputs and safety

Resolve the server URL including base path, intended device, driver, app,
expected screen and an identifying element. Require a dedicated test target
and permission for launch and any installation or reset effects. Resolve
ambiguity before creating a session.

- Never replace an existing session. Stop and request a free, dedicated
  target if the selected one is in use.
- Do not dismiss permissions implicitly. Leave an unapproved prompt unchanged
  and report the blocked step.

## Workflow

1. Confirm driver setup evidence or use `skills/setup/SKILL.md` for missing
   prerequisites. Reuse an existing server when specified. Record ownership
   of any server started for this check. A ready status proves reachability only.
2. Load `contexts/tools/appium/capabilities.md` and `contexts/tools/appium/automation/mobile-session.md`.
   Check target availability separately from driver readiness before POST.
   Use the project's client or the documented protocol sequence. Record
   the new session ID privately immediately after creation.
3. Verify the returned platform and driver, foreground app and expected
   screen. Read nonempty source, capture a local screenshot and locate the
   identifying element in the expected context. Check its identity and
   visibility. A system prompt or launcher is a different screen.
4. Only if requested, perform one approved interaction and wait for a
   specific changed state.
5. In a finally block delete only the session created here, then stop only
   the server started here. Preserve the first failure if cleanup also fails.

## Completion

Report each stage as passed, failed, blocked or skipped with sanitized
evidence. Require creation, correct app, source, screenshot, lookup,
requested interaction and owned cleanup for a pass. If a step fails,
report the first failing command and hand supported symptoms to
`skills/troubleshooting/appium-troubleshooting/SKILL.md`. Keep private
artifacts local. A read-only check leaves interaction untested.

## Self-Improvement Prompt

Report any missing or ambiguous step with the affected asset path and proposed wording.
