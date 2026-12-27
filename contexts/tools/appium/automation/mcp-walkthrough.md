---
security_profile: appium-local-workflows
owner: appium
id: appium.automation.mcp-walkthrough
name: mcp-walkthrough
description: "Translate Appium MCP observations into standalone test steps"
---

# From an Appium MCP walkthrough to a standalone test

## Before a live embedded iOS Simulator session

Check the capabilities returned by `prepare_ios_simulator`. With
`skipWda: true`, preparation skips WebDriverAgent (WDA), but Appium MCP
3.5.4 still defaults to `appium:usePrebuiltWDA=true` for simulators.
If the selected build directory has no compatible runner and a local
build is intended, pass `"appium:usePrebuiltWDA": false` in the create
capabilities so XCUITest builds WDA. Preserve a working prebuilt setup.
Keep this choice in the session configuration for the intended target.

## Translate each interaction

When a runner provides `appium_agent_history`, read each sample after
its commands. Pair every mutation with a verified locator and the
intended postcondition. Row positions can change after a redraw. If
the history only identifies a command type, recover the target from
the runner step or a scoped lookup before writing the test.

Translate the observed transition into a bounded client wait. For
example, after refreshing seats, locate the seat again before tapping.
After checking availability, wait for a unique enabled Reserve button,
tap it once outside the wait, then assert the booking confirmation.
Keep sample timings as evidence instead of copying them as sleeps.

Use a snapshot ref only with the snapshot that supplied it. Record the
target's context, scope and verified locator before navigation. After
the action, query the destination afresh. For example, an iOS Settings
snapshot can contain both a cell and a button named About. Verify the
intended cell with a type constraint before using it as a success marker.

Use the project's locator API. For raw WebDriver, translate the two MCP
`appium_find_elements` fields when constructing the request body for
`POST /session/{sessionId}/elements`. Preserve the strategy and selector
strings exactly. For a scoped search use the corresponding child lookup.

```js
const locator = {
  strategy: '-ios predicate string',
  selector: 'type == "XCUIElementTypeCell" AND name == "About"',
};
const body = {using: locator.strategy, value: locator.selector};
```

When writing or adapting WebdriverIO code, check each element ID against
its lookup. For raw `findElement` and `findElements` results, replace
`ref.elementId` with `ref['element-6066-11e4-a52e-4f735466cecf']` in calls
such as `isElementDisplayed` and `getElementRect`. Keep `.elementId` on
element wrappers from `$` or `$$`.

For native `appium_get_element_attribute` calls, use `visible` with
XCUITest and `displayed` with UiAutomator2. An unsupported attribute
is a lookup error, not evidence that the element is hidden. In the
standalone test use the client's displayed-state check or
`GET /session/{sessionId}/element/{elementId}/displayed` on either driver.
For a newly appearing marker, verify absence before the action and wait
for one visible match afterward.
