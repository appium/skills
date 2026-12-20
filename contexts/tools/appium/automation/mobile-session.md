---
security_profile: appium-local-workflows
owner: appium
id: appium.automation.mobile-session
name: mobile-session
description: "Mobile session smoke checks over WebDriver"
---

# Mobile session smoke checks over WebDriver

Resolve every route relative to the configured Appium base path. Keep the
device identifier, authentication and app data out of shared transcripts.
Use bounded request timeouts and inspect both HTTP status and W3C errors.

For an installed Android test app, adapt this POST to `/session`. Replace
every placeholder locally. Confirm noReset is appropriate for the test.

```json
{
  "capabilities": {
    "alwaysMatch": {
      "platformName": "Android",
      "appium:automationName": "UiAutomator2",
      "appium:udid": "<selected serial>",
      "appium:appPackage": "<package>",
      "appium:appActivity": "<launch activity>",
      "appium:noReset": true
    }
  }
}
```

For iOS use iOS, XCUITest, the selected UDID and `appium:bundleId` in
place of both Android launch keys. For an approved install, supply a
server-accessible `appium:app` matching the target. Preserving data does
not guarantee a fresh launch or a particular starting screen.

Use value.sessionId and value.capabilities from the response. On an
ambiguous create timeout, check the server log for that attempt before
retrying. Never sweep all sessions.

Under `/session/{id}` perform these checks on the same session.

- GET `/source` and GET `/screenshot`. Check that the returned screenshot
  decodes to an image. Correlate screen markers with the active package
  (Android current package) or bundle (XCUITest mobile: activeAppInfo).
- POST `/elements` with e.g. `{"using":"accessibility id","value":"Cart"}`
  for a known native marker. Require one intended match. Use the W3C
  element reference for GET `/element/{elementId}/displayed`.
- DELETE `/session/{id}` at the server base. Check the response, report an
  uncertain teardown explicitly and keep failures separate from lookup.
