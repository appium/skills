---
name: appium-test-generation
description: Generate or extend an automated Appium test from a user scenario or observed mobile interactions. Use the requested client language and test runner, then replay the focused test when authorized. Use live automation for one-off navigation.
metadata:
  renma.id: skill.appium-test-generation
  renma.published-entrypoint: "true"
  renma.title: Appium Test Generation
  renma.owner: appium
  renma.tags: '["automation","test-generation"]'
  renma.optional-context: '["contexts/tools/appium/capabilities.md"]'
  renma.requires-context: '["contexts/tools/appium/automation/client-test.md"]'
  renma.security-profile: appium-local-workflows
---

# Appium Test Generation

## Define the test

Identify the starting state, test data, steps and user-visible result.
Inspect the project manifest, lockfile, runner, fixtures and a nearby test.
Use the requested client and existing project conventions. Resolve conflicts
before adding a new dependency or choosing a different stack. Keep device
identifiers, endpoints and secrets in existing configuration or fixtures.

## Workflow

1. Map each step to a screen, context, locator, action and observable
   outcome. Use supplied evidence or an authorized test session. Verify
   unique matches when possible. Flag guessed selectors explicitly.
   Do not execute purchases, sends, deletes or resets without scope for
   those effects, including the extra effects of replay.
2. Load `contexts/tools/appium/automation/client-test.md` for implementation and replay.
   For a new session configuration also read `contexts/tools/appium/capabilities.md`.
   Reuse the existing driver lifecycle. Write the smallest test that
   exercises the scenario with a meaningful final assertion.
3. Check syntax or compile with the project toolchain. Use the runner's
   focused selection to confirm discovery and execute only the intended
   case from its declared starting state. Verify the runner actually ran
   the case. Preserve failure evidence before changing a wait or locator.
4. Fix generated-code errors and rerun when safe. Keep product failures
   visible. Never relax the assertion to make a replay pass.

## Deliver

Give the test path, exact focused command, fixture requirements, assertions
and replay result. Distinguish passed, failed, skipped and unverified.
When replay is blocked, include the precise missing prerequisite and all
unchecked assumptions. A compile or collection pass alone is not a replay.

## Self-Improvement Prompt

Report any missing or ambiguous step with the affected asset path and proposed wording.
