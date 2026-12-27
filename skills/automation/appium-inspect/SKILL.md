---
name: appium-inspect
description: Use for Appium locator discovery on Android, iOS or WebView, including requests to suggest a stable selector from page source or find a unique element without tapping it. Consult the inspection steps before requesting missing XML or inspecting a live screen. Route existing lookup failures to appium-troubleshooting.
metadata:
  renma.id: skill.appium-inspect
  renma.published-entrypoint: "true"
  renma.title: Appium Screen Inspection
  renma.owner: appium
  renma.tags: '["automation","inspect"]'
  renma.requires-context: '["contexts/tools/appium/automation/locator-selection.md"]'
  renma.security-profile: appium-local-workflows
---

# Appium Screen Inspection

## Inputs and safety

Resolve the requested element, target app and screen, available session
and permitted artifacts. Use only the specified session. For supplied source
or images without a live session, provide candidates with explicit limits.
Never tap, scroll, restart or dismiss a dialog during read-only inspection.
Stop and report the obstruction if a lookup would require changing the screen.

## Workflow

1. Record platform, driver, current context and foreground screen.
   In a browser record the window and frame if known. Compare current
   source with a screenshot when allowed. Recheck if they show different
   screens. Keep content local and redact user data in examples.
2. Load `contexts/tools/appium/automation/locator-selection.md` for the active context.
   Identify the intended control by role, label and surrounding container.
   Consider the actionable ancestor when the label is a child.
3. Run plural lookups from the intended root. Record strategy, value,
   scope and match count. For each promising match check role, stable
   attributes and bounds against the target. Record displayed and enabled
   separately. Neither guarantees that a tap will land.
4. Repeat the preferred query after a fresh observation on the same
   stable screen. Discard stale references. Keep ambiguous results visible
   and ask for a distinguishing property if no unique scope exists.

## Result

Return the recommended strategy and value, required context and parent,
match counts, evidence for identity and one fallback when justified.
Mark verified only for repeatable unique live matches with confirmed
identity. Distinguish uniqueness on this screen from cross-run stability.
An image alone cannot establish an accessibility identifier.

## Self-Improvement Prompt

Report any missing or ambiguous step with the affected asset path and proposed wording.
