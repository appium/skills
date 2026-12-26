---
security_profile: appium-local-workflows
owner: appium
id: appium.troubleshooting.references.xcuitest-element-lookup

---

# XCUITest Element Lookup Troubleshooting

## Official Reference
- `https://appium.github.io/appium-xcuitest-driver/latest/troubleshooting/element-lookup/`

## When To Read This
- elements visible to a human are missing in Appium Inspector
- source dumps look incomplete
- an iOS locator works intermittently
- lookup is unexpectedly slow

Use the official guide for the full symptom matrix. This page keeps only the local checks that are easiest to miss.

## Local Triage
1. Collect source from the same environment as the failing test: same simulator or device, OS version, app build, orientation, and permission state.
2. Confirm the element exists in the current source dump before changing selector syntax.
3. Inspect the attributes the element actually exposes: `name`, `label`, `value`, type, visibility, and enabled state.
4. Verify the active application and window in WebDriverAgent. System alerts, share sheets, and other overlays may belong to a different active app.
5. Change snapshot-related settings only after confirming a deep or incomplete tree problem, then compare the same single lookup before and after.

## Web content is visible but a CSS lookup fails

1. Use `appium_context` with `action=list` to check the current and available
   contexts. A `WKWebView` can expose text in native XML while a CSS lookup
   in `NATIVE_APP` returns zero matches.
2. If no matching `WEBVIEW_*` appears after a bounded wait, check that the
   app makes the view inspectable. In the Appium debug log, identify the
   intended Web Inspector page by title or URL. Compare its reported bundle
   identifier with the identifiers XCUITest tried to match.
3. If the page is present under an unmatched identifier, add only that
   observed identifier to `appium:additionalWebviewBundleIds` for a new
   session. Avoid a wildcard. List contexts again.
4. Use `appium_context` with `action=switch` and the current WebView ID.
   Verify the active context and a distinctive HTML marker, then repeat
   the same CSS lookup with fresh element handles. Return to `NATIVE_APP`
   before resuming native steps.

## Notes
- A missing element in source is usually an accessibility, app-state, or active-application problem first, not a locator problem.
- If the app uses web content, confirm the current context before continuing native lookup debugging.
