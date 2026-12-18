---
security_profile: appium-local-workflows
owner: appium
id: appium.troubleshooting.references.uiautomator2-locators
optional_context:
  - contexts/platform/android/cli-diagnostics.md
  - contexts/tools/appium/troubleshooting/references/android-webview.md

---

# UiAutomator2 Locators

## Official Reference
- `https://appium.github.io/appium-uiautomator2-driver/latest/reference/locator-strategies/`

Use the driver docs for the full strategy list and performance tradeoffs. Keep this page for the extra triage that is easy to miss during debugging.

## Local Guidance
- For the same single failing lookup, capture the locator strategy and value, screenshot, current context and context list, page source, Appium server-log window, app state, and timestamp. Keep this artifact set aligned to one screen state before comparing selectors.
- Inspect the current page source before changing the selector. Verify whether the target is exposed as `content-desc`, resource id, text, or only as a visual label.
- If the app is hybrid, confirm the current context before debugging native locators.
- `-android uiautomator` is useful when ids or accessibility metadata are missing, but keep the query narrow and readable enough to debug from logs.
- Treat a working `xpath` as proof that the node exists, not as the preferred final fix. Replace it with a stronger native locator when the source exposes one.
- If the target node is absent from the current page-source snapshot, this is usually an app-state, accessibility, or context problem rather than locator syntax.

For a missing native node, use `contexts/platform/android/cli-diagnostics.md`
when an independent Android CLI comparison is useful and an isolated run
is available. Avoid running CLI layout or input alongside UiAutomator2.

## Hybrid App Checks
- Before changing a selector, compare `NATIVE_APP` and `WEBVIEW_*` source
  snapshots from the same screen. If the node exists only in the DOM, switch
  to the matching WebView and repeat the lookup.
- After Chrome or Android System WebView updates, check package versions using
  `contexts/tools/appium/troubleshooting/references/android-webview.md`.
- Use UiAutomator2's Chromedriver compatibility guidance before community
  fallback. Check `appium:chromedriverExecutable`, `appium:chromedriverExecutableDir`,
  mapping, or automatic discovery if the driver version is incompatible.

## Validation
- Re-run the smallest failing lookup.
- Compare the returned attributes against the actual source dump.
- If an `xpath` fix works but a stronger native locator is available, prefer the native locator before closing the issue.
