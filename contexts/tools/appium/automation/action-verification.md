---
security_profile: appium-local-workflows
owner: appium
id: appium.automation.action-verification
name: action-verification
description: "Verify a mobile action before proceeding"
---

# Verify a mobile action before proceeding

Use a baseline and a specific postcondition. Poll fresh observations up to
the scenario deadline. A successful command response alone is insufficient.
Avoid replaying a mutation while waiting for the UI to settle.

| Action | Check before continuing |
|---|---|
| Open a screen | Expected title and a control specific to that screen appear |
| Toggle a switch | Read selected or checked state against the requested value |
| Clear a field | Distinguish empty content from a placeholder or fixed formatter prefix |
| Enter text | Compare normalized content or an independent validation indicator for masked fields |
| Scroll | Compare first and last visible row identities within the same container |
| Switch context | Verify active context and a known native or HTML marker |
| Submit | Confirm a receipt or other unique completion state without resubmission |

A foreground package can match while a system dialog owns the visible UI.
Check the title and owner of the current window before acting. An Android
app-not-responding dialog may name a different app. If an approved action
such as Wait is appropriate, perform it once, then poll for both the
dialog to disappear and the intended app marker to appear. The first
snapshot may still show the old dialog. Stop on persistence or recurrence
rather than closing another app or tapping through the overlay.

For a partly covered field, check focus, keyboard and overlays before
clearing. If old content remains, stop before appending replacement text.
Do not expose protected input to verify it.

For scrolling, set a finite gesture budget. Stop at the target or an
end marker. If the viewport repeats, do not repeat the same gesture.

Treat the `appium_agent_scroll` result as a fresh observation. For a
diff, match `base` to the saved snapshot, resize rows to `length` and
apply `updates` first. If the target or anchor is unique in scope, use
its ref with the returned `snapshot` directly. Skip another snapshot
or locator lookup just to confirm that ref. Refresh on a missing or
mismatched base, ambiguity or an intervening UI change.

If a parent may have taken a horizontal swipe and `nestedSwipe` is
available, try it once within budget with the visible child's
`anchorRef` from that result. Stop if still blocked.

For native to web transitions, locate the intended window again and
discard handles from the previous context.

After `appium_agent_actions` returns `targetReached: false`, the action
has already run and the tool has rechecked the screen. If feedback
could arrive late, take one fresh snapshot with `includeText: true`.
If nothing changed, report the outcome as unconfirmed. Keep polling
within budget only for a pending state, new progress or a known delay.
Never replay the action just to verify it.

After a timeout distinguish an unchanged state, a delayed success and an
unknown outcome. Retry only a safe repeatable action after identifying a
changed condition. For an uncertain submission report what can be verified
from the current screen and request direction before any resubmission.
