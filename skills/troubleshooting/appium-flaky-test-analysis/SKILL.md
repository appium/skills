---
name: appium-flaky-test-analysis
description: Investigate intermittent Appium test failures by comparing attempts, isolating one variable and checking a targeted change. Use for sporadic timeouts, order dependence or CI-only instability. Route consistent supported driver failures to appium-troubleshooting.
metadata:
  renma.id: skill.appium-flaky-test-analysis
  renma.published-entrypoint: "true"
  renma.title: Appium Flaky Test Analysis
  renma.owner: appium
  renma.tags: '["troubleshooting","flaky-test-analysis"]'
  renma.requires-context: '["contexts/tools/appium/troubleshooting/paired-attempts.md"]'
  renma.security-profile: appium-local-workflows
---

# Appium Flaky Test Analysis

## Establish the comparison

Identify the exact case, expected state, failure signature and available
attempts. Keep initial outcomes separate from retries. Start with existing
logs, traces and authorized screenshots. Redact identifiers, credentials,
typed content and private app data. Keep artifacts local.

## Workflow

1. Load `contexts/tools/appium/troubleshooting/paired-attempts.md`. Choose the closest passing and failing attempts.
   If only one outcome is available, state the missing comparison. For a
   consistent supported driver failure use
   `skills/troubleshooting/appium-troubleshooting/SKILL.md`.
2. Align by scenario step and command. Find the first meaningful divergence
   and distinguish it from the final exception. Rank plausible causes and
   identify an observation that would disprove the leading one.
3. If authorized and repeatable, run a bounded experiment on a test target.
   Define the attempt and time limits, initial state and stop conditions
   first. Avoid replaying external effects or resetting shared data.
   Change one variable. Keep the original assertion and record every attempt.
4. Propose the smallest change tied to the evidence. Apply only within
   scope. Repeat under comparable conditions, including the original
   failing order or parallelism. Stop on unexpected side effects, lost
   isolation or the agreed limit.

## Result

Report the compared attempts, first divergence, alternative explanations,
experiment, before and after failure counts with denominators, and any
untested conditions. Use inconclusive when samples or controls are missing.
A green retry or a short streak cannot establish that the flake is gone.

## Self-Improvement Prompt

Report any missing or ambiguous step with the affected asset path and proposed wording.
