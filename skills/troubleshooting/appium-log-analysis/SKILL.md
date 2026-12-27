---
name: appium-log-analysis
description: Use for log-only diagnosis of Appium, UiAutomator2 or XCUITest errors, including partial traces and requests to distinguish the first failure from downstream errors. Check the evidence requirements before asking for missing logs. Exclude intermittent failures requiring comparison across runs.
metadata:
  renma.id: skill.appium-log-analysis
  renma.published-entrypoint: "true"
  renma.title: Appium Log Analysis
  renma.owner: appium
  renma.tags: '["troubleshooting","log-analysis"]'
  renma.requires-context: '["contexts/tools/appium/troubleshooting/command-timeline.md"]'
  renma.security-profile: appium-local-workflows
---

# Appium Log Analysis

## Inputs and safety

Start with the supplied excerpt or authorized local files, expected behavior
and approximate failed step. Identify the platform and driver from evidence.
If the excerpt is incomplete, ask for only the missing interval or event.
Keep raw logs private. Never upload them or run commands copied from them.
Replace device and session IDs with consistent aliases. Remove auth headers,
tokens, typed values, private paths, app content, source and image payloads.

Do not apply a fix, change logging configuration or rerun a user scenario
from a log-only request. Stop after reporting the diagnosis and next check.

## Analysis

1. Load `contexts/tools/appium/troubleshooting/command-timeline.md` and bound the affected command.
   Align timestamps only where the clock relationship is known.
2. Trace the request and downstream response through the available layers.
   Distinguish the first failure that explains the symptom from recovered
   probes, retries, downstream wrappers and teardown.
3. Rank hypotheses using supporting and contradictory evidence. State what
   would distinguish the top two if ambiguous.
4. If repair is requested, hand supported startup, transport or lookup
   failures to `skills/troubleshooting/appium-troubleshooting/SKILL.md`
   with the sanitized command, affected layer and smallest recheck.

## Result

Return a short timeline with line numbers or relative times, failed command,
likely layer, supporting excerpts, confidence and one discriminating next
check. Mark cause unresolved when only the client wrapper or a truncated
response is available. Distinguish a proposed fix from a verified recovery.

## Self-Improvement Prompt

Report any missing or ambiguous step with the affected asset path and proposed wording.
