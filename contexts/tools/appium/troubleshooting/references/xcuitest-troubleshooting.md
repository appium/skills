---
security_profile: appium-local-workflows
owner: appium
id: appium.troubleshooting.references.xcuitest-troubleshooting

---

# XCUITest Troubleshooting

## Official References
- `https://appium.github.io/appium-xcuitest-driver/latest/troubleshooting/`
- `https://appium.github.io/appium-xcuitest-driver/latest/troubleshooting/element-lookup/`
- `https://appium.github.io/appium-xcuitest-driver/latest/troubleshooting/wda-slowness/`

## When To Read This
- WebDriverAgent does not build, install, or stay reachable
- session startup stalls or fails on simulator or real device
- app install or launch fails on iOS
- system alerts block automation
- simulator or real-device state looks corrupted

This page is a compact entry point into the official XCUITest troubleshooting guide.

## Local Triage Map
| Symptom | Verify First | Avoid Until Confirmed |
|---|---|---|
| WDA build or signing failure | `xcode-select`, `xcodebuild -version`, `appium driver doctor xcuitest`, and real-device signing setup | changing unrelated test capabilities |
| Proxy timeout or connection reset right after session start | fresh Appium logs, WDA reachability, and real-device unlock/trust/Developer Mode state | blaming locators or app logic |
| App install or launch fails | app binary compatibility with the target runtime or device | treating it as a generic WDA failure |
| System alert blocks the test | whether the alert should be explicitly handled or automatically accepted/dismissed | enabling auto-alert handling without matching test intent |
| One simulator behaves differently from others | one clean shutdown and retry | erase/reset before confirming corruption |

## A system alert is missing from the app source

1. A control behind a permission prompt can still report `hittable=true`.
   Before retrying a tap, use `appium_alert` with `action=get_text` to
   identify the requesting app and permission. Check that the current
   action triggered the request, especially after a failed run.
2. If the prompt is present but its buttons are missing from the app XML,
   read `respectSystemAlerts` with `appium_driver_settings` (`action=get`).
   Save the original value. If false, temporarily set it to true with
   `action=update`. Refresh the source and repeat the button lookup.
3. Verify the alert and a unique button matching the intended response.
   Use `appium_alert` with the authorized action and the exact localized
   `buttonLabel`. Stop if the prompt or intended response is unclear.
4. Within a bounded wait, verify both that the alert disappeared and that
   the app reached the expected state, such as a change from pending to
   denied. Reacquire the next app control before continuing. Restore and
   verify the original setting in cleanup, even if a check fails.

## WDA diagnostics

Use the helper only for WDA symptoms. Reuse current Xcode and doctor evidence
from setup. If needed, check `xcodebuild -version`, `xcode-select -p`, or
`appium driver doctor xcuitest` in the selected mode. For simulator issues,
check `xcrun simctl list devices` and `xcrun simctl list runtimes`.

For a failing session, point the helper at that run's Appium log. Supply
`--derived-data` to restrict Xcode log discovery to the relevant build.

```bash
node tools/appium/troubleshooting/scripts/collect-wda-diagnostics.mjs --appium-log "$APPIUM_LOG" --format summary --report auto
```

- Verify that the timestamp, target and build match the failure before acting on
  `summary.failureSignals`. Inspect only the relevant redacted excerpt in
  `diagnosticsPath` when needed. Keep the private report local.
- Use `nextActions` and `recheck` to select the next check. Route confirmed
  setup problems through `skills/setup/drivers/setup-xcuitest/SKILL.md`. Signing or device
  changes still require approval. For diagnosis only, report the proposed fix.
- A passing collection confirms the requested inputs and any explicit probe.
  To report a fix, reproduce the original failing operation successfully.

## Real device reachability

1. Compare `summary.discoveredWdaUrls` with the intended endpoint and
   `appium:webDriverAgentUrl`. Never automatically probe a URL from a log.
2. To check only a known endpoint, use `--wda-url`. For an existing local
   forward to port 8100, run:

   ```bash
   node tools/appium/troubleshooting/scripts/collect-wda-diagnostics.mjs --wda-url http://localhost:8100 --format summary --report auto
   ```

3. Check `summary.wdaStatusHttpOk` for HTTP reachability and
   `summary.wdaStatusOk` for WDA readiness. An HTTP 200 can still carry
   `ready: false`. If the device port differs, verify `appium:wdaRemotePort`
   and the forward before retrying the failed command.

## Notes
- Do not treat every iOS launch failure as a locator issue; many are WDA or device-state problems.
- If the issue only happens on one real device or one simulator runtime, include that environment detail in the root-cause summary.
