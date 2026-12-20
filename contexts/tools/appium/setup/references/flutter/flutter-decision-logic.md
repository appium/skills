---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.references.flutter.flutter-decision-logic
name: "flutter-decision-logic"
description: "Select a compatible Flutter driver and verify the target-specific connection."
---

# Flutter setup decisions

Check the [driver guide](https://github.com/appium/appium-flutter-driver#readme)
and [release history](https://github.com/appium/appium-flutter-driver/blob/main/driver/CHANGELOG.md)
for the selected version. Resolve CLI and listing errors before deciding a driver is missing.
Confirm the exact `flutter` entry with `appium driver list --installed`.

- Appium 4 uses driver 5 or later. Install a missing driver with
  `appium driver install --source=npm appium-flutter-driver`.
- Appium 3 uses driver 3 or 4. Install the last compatible version with
  `appium driver install --source=npm appium-flutter-driver@4.7.0`.
  Chrome requires at least 4.3, Edge 4.5 and native desktop 4.6.
- Check `npm view appium-flutter-driver@<version> engines peerDependencies`
  against the actual Node, npm and server versions, including any prerelease.
  For local mode use authorized project dependencies and the local command profile.

## Mobile

Use a debug or profile build with the test extension. Verify the intended
Android device or emulator with `adb devices -l` and confirm SDK and Java
availability. For iOS use a Mac with Xcode, a booted simulator or a trusted
device and valid WebDriverAgent signing for hardware. Check the bundled
UiAutomator2 or XCUITest requirements for the chosen release. Avoid installing
separate Appium drivers solely for the Flutter context.

Require `appium driver doctor flutter` to pass for the selected platform.
The helper sets only `SKIP_IOS=1` for Android or `SKIP_ANDROID=1` for iOS in
the doctor subprocess. Recheck after fixing required issues. Use `Android` or
`iOS` as platformName and the selected build as `appium:app`.

## Native desktop

Use a running debug build on macOS or Windows. The test harness controls
startup and shutdown. Verify that the harness maps the loopback Dart VM
Service WebSocket URL (including its full path ending in `/ws`) directly to
`appium:observatoryWsUri` at runtime. Never read or print the URL. Set
platformName to `Mac` or `Windows` and omit browserName. Detaching leaves
the application running.

## Flutter web

Use a served test build. In the test entry point import `driverLog` from
`package:flutter_driver/flutter_driver.dart` and set
`driverLog = (source, message) => debugPrint('$source: $message');`
before enabling the extension. Confirm the test URL loads.

| Target | platformName | browserName | Absolute executable path variable |
| --- | --- | --- | --- |
| Chrome | Mac, Windows, Linux | chrome | `CHROMEDRIVER_EXECUTABLE` |
| Edge | Windows | MicrosoftEdge | `MSEDGEDRIVER_EXECUTABLE` |

Verify the installed browser and a trusted, matching WebDriver version.
Set the variable in the Appium server environment before startup. The helper
checks file availability only. Preserve executable checksum verification.
Navigate to the served URL after session creation. Compiled web apps require
no Dart VM Service URL.
