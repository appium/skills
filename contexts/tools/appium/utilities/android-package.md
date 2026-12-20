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

If either command is missing from PATH, check the selected SDK's
`build-tools` directory before proposing installation. Choose an installed
version containing both tools. For example, in Windows PowerShell with
Build Tools 36.0.0 installed and $apk set to the full APK path:

```powershell
Get-ChildItem "$env:ANDROID_HOME/build-tools" -Directory -Name
$bt = "$env:ANDROID_HOME/build-tools/36.0.0"
& "$bt/aapt2.exe" dump badging "$apk"
& "$bt/apksigner.bat" verify --verbose "$apk"
```

Check each command's exit status before interpreting its output. Individual
signature schemes can be false even when overall verification succeeds.

Read the minimum API from minSdkVersion or sdkVersion. If unclear, use
`apkanalyzer manifest min-sdk "$apk"`. Do not substitute the compile or
target SDK. Record package name, launchable-activity (including aliases),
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
