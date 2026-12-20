---
security_profile: appium-local-workflows
owner: appium
id: appium.automation.locator-selection
name: locator-selection
description: "Choosing native and web locators"
---

# Choosing native and web locators

Choose the strategy the active driver can evaluate. Compare at least the
likely stable candidate and the relevant ambiguity when duplicates exist.

- Android UiAutomator2 native. Try a stable resource-id with the id
  strategy or content-desc with accessibility id. A text label is
  locale-sensitive. Repeated RecyclerView children often share IDs.
  Find the intended row first, then query within it.
  For tab navigation compare the clickable container with its child
  label. The selected and unselected labels can have different resource
  IDs shared by multiple tabs. Prefer a verified unique tab ID. Check
  content description and bounds on both reads. If a system dialog owns
  the source, report that obstruction before rejecting the app locator.

- XCUITest native. Try an accessibility identifier. A name derived from
  label can change with localization. For duplicates, narrow by type and
  stable attributes with an iOS predicate or a scoped class chain. Check
  the element type to exclude an unintended application or container.
- WebView. Confirm HTML in the intended browsing context. Prefer stable
  IDs or CSS such as `[data-testid="save"]`. Native XML attributes are
  not CSS evidence. If a frame switch is necessary, describe it or obtain
  permission to change and restore session state first.

Prefer a relative, scoped XPath when the relationship is the only stable
signal. Avoid absolute indices. For example, two Save controls can have
identical labels and bounds in different tabs. Scope to the visible editor
and verify its identity before searching descendants. Report zero matches
separately from invalid selector or unsupported strategy errors.
