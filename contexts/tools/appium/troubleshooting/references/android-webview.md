---
security_profile: appium-local-workflows
owner: appium
id: appium.troubleshooting.references.android-webview
---

# Android WebView version checks

For Espresso or UiAutomator2 hybrid sessions, identify the active WebView
provider on the failing device. Check the relevant package below. If multiple
devices are connected, select the same target with `adb -s <serial>`.

```bash
adb shell dumpsys package com.android.chrome | grep versionName
adb shell dumpsys package com.google.android.webview | grep versionName
adb shell dumpsys package com.android.webview | grep versionName
```

Compare the provider's version with the Chromedriver used by the session.
An absent package may simply mean the device uses another provider. Confirm
the target context and retry the same WebView lookup after an approved fix.
