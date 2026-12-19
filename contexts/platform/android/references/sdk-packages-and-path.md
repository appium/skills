---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.references.android.android-sdk-packages-and-path
name: "android-sdk-packages-and-path"
description: "Configure Android SDK environment variables, accept licenses, and install required SDK packages"

---

# android-sdk-packages-and-path

## Configure Android SDK Variables

Keep a valid custom SDK root. For macOS or Linux, set a default only if unset.

```bash
if [ -z "$ANDROID_HOME" ]; then
  case "$(uname -s)" in
    Darwin) export ANDROID_HOME="$HOME/Library/Android/sdk" ;;
    Linux) export ANDROID_HOME="$HOME/Android/Sdk" ;;
  esac
fi
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:$PATH"
```

Windows PowerShell:

```powershell
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
$env:PATH = "$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\cmdline-tools\latest\bin;$env:ANDROID_HOME\emulator;$env:PATH"
```

## Install only missing packages

Reuse the Android helper's `installed` flags. Skip installation when the
required packages are present. Obtain explicit approval for any license
changes first. With Android CLI, run one command per missing package.
For example, to repair missing ADB on macOS or Linux:

```sh
android --no-metrics --sdk="$ANDROID_HOME" sdk install platform-tools
```

Use `emulator`, `'platforms;android-35'` or `'build-tools;35.0.0'` as needed,
respecting project versions. For legacy tools use
`sdkmanager --sdk_root="$ANDROID_HOME" "platform-tools"` with the missing
package IDs. Review license prompts interactively. In PowerShell replace
`$ANDROID_HOME` with `$env:ANDROID_HOME`.

Run `node tools/appium/setup/scripts/check-android-env.mjs --format summary --report auto`
after changes. Verify `summary.sdkInventoryOk`, required `installed` flags
and `paths.missingRecommendedPathEntries`. Report unresolved PATH entries.
