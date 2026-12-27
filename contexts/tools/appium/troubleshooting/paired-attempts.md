---
security_profile: appium-local-workflows
owner: appium
id: appium.troubleshooting.paired-attempts
name: paired-attempts
description: "Compare intermittent Appium failures"
---

# Compare intermittent Appium failures

Keep one row per attempt. Record build, app and driver versions, OS,
device alias, worker, preceding test, reset policy, context, wait budget,
elapsed time, observed state and outcome. Record skipped or interrupted
attempts separately. Group failures by signature before counting.

Compare events relative to a shared marker such as launch or tap.
Check state immediately before the failure and after the last shared
successful step. Preserve differences in configuration as possible
confounders. Do not infer ordering from unsynchronized host clocks.

If a runner records `appium_agent_history`, capture each attempt before
the next recording replaces it. Align the commands leading to each
sample and compare the first different lookup, wait or observed state.
Use the saved `appium_agent_failure` ID from the same session for
failure-time evidence. Identical rows can hide replaced elements and
short-lived feedback can fall between samples. Check the driver error
and lookup order before concluding that the UI stayed unchanged.

| First divergence | Focused comparison |
|---|---|
| A loading overlay persists on the failing run | Measure time to the expected control becoming actionable under the same load |
| A list redraw invalidates a cached element | Reacquire by stable row identity after the redraw |
| Failure follows another test | Compare isolated execution with the same ordered pair and fixture state |
| Failures coincide with concurrent sessions | Check device assignments and driver ports, then isolate the conflicting resource |
| Native lookup follows a web step | Record active context at the boundary and verify restoration |
| CI starts on another screen | Compare permissions, locale, app data and startup activity before changing waits |

To test suspected state leakage, alternate two authorized prior screens
in a fixed order. Record both the screen left by the previous action and
the screen observed after fixture setup. Repeat the same order with only
the fixture restoring the required start screen. Keep the test and its
assertions unchanged. Separate fixture failures from tests that ran.
Label deliberate perturbations as a controlled experiment and report
counts by starting condition, not as a production flake rate.

Example: two of ten first attempts timed out. Both retries passed.
Report 2/10 initial failures and 2/2 retry recoveries. If the changed
condition yields 0/10 initial failures, report the observation and sample
size. Do not pool retries with first attempts or claim permanent resolution.
