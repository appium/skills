---
security_profile: appium-local-workflows
owner: appium
id: appium.utilities.android-package
name: android-package
description: "Android package and launch metadata"
---

# Android package and launch metadata

For an APK use the installed Android SDK Build Tools against the same file.

```sh
aapt2 dump badging "$apk"
apksigner verify --verbose "$apk"
```

Record package name, sdkVersion, launchable-activity (including aliases),
native-code and required features. Compare API levels numerically. For
native libraries require an ABI intersection with the device. A missing
native-code line alone cannot establish compatibility. Check lib entries
and whether this is only one split. Signature verification does not prove
update compatibility with an installed package.

For a missing launcher, inspect `apkanalyzer manifest print "$apk"` for
an enabled MAIN/LAUNCHER activity or alias. Never invent MainActivity.
A split APK may need its base and configuration splits together.

An AAB is a publishing artifact. An APKS archive may contain several
mutually exclusive variants. Inspect entry names locally, never choose the
first APK by order. If bundletool was requested, follow
`contexts/platform/android/bundletool.md` and use its manifest dump for the
base module or extract the set for the selected device spec into a fresh
temporary directory. Otherwise request a matching installable build if
metadata is insufficient. Do not infer split support from the extension.
