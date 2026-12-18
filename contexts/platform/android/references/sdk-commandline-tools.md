---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.references.android.android-sdk-commandline-tools
name: "android-sdk-commandline-tools"
description: "Install Android SDK command-line tools when missing from the selected SDK"

---

# android-sdk-commandline-tools

## Platform Defaults

- macOS: `$HOME/Library/Android/sdk`
- Linux: `$HOME/Android/Sdk`
- Windows: `%LOCALAPPDATA%\Android\Sdk`

## Bootstrap with Android CLI

When command-line tools are missing and modern Android CLI is available,
skip the manual archive, extraction and temporary sdkmanager steps below.
Set `ANDROID_HOME` to the selected SDK first. Confirm approval for package
and license changes because installation can write license files without
a prompt. Use the SDK root explicitly, including for an empty SDK.

```sh
android --no-metrics --sdk="$ANDROID_HOME" sdk install 'cmdline-tools;latest'
android --no-metrics --sdk="$ANDROID_HOME" sdk list
```

In PowerShell use `$env:ANDROID_HOME` in place of `$ANDROID_HOME`.
Verify `cmdline-tools/latest` in the installed rows and the sdkmanager
executable under that SDK. Continue with only missing packages. If the CLI
is unavailable, use the platform fallback below. If inventory fails, check
repository connectivity before reinstalling.

## macOS Android Studio Path

- Download Android Studio from `https://developer.android.com/studio`.
- Prefer installing `Android Studio.app` in `/Applications`; use `$HOME/Applications/Android Studio.app` only when the user explicitly requests a user-local app install or `/Applications` is unavailable.
- Check `/Applications/Android Studio.app` before `$HOME/Applications/Android Studio.app`.
- Use Android Studio's bundled JBR when command-line tools require Java.
- Keep the Android SDK at the macOS user-local default `$HOME/Library/Android/sdk`, even when Android Studio itself is installed in `/Applications`.

macOS CLI tools example:

```bash
ANDROID_TOOLS_TMP_DIR="$(mktemp -d)"
curl -L -o "$ANDROID_TOOLS_TMP_DIR/commandlinetools-mac-latest.zip" https://dl.google.com/android/repository/commandlinetools-mac-14742923_latest.zip
unzip -q "$ANDROID_TOOLS_TMP_DIR/commandlinetools-mac-latest.zip" -d "$ANDROID_TOOLS_TMP_DIR/android-cmdline-tools"
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
if [ ! -d "$JAVA_HOME" ]; then
  export JAVA_HOME="$HOME/Applications/Android Studio.app/Contents/jbr/Contents/Home"
fi
export PATH="$JAVA_HOME/bin:$PATH"
"$ANDROID_TOOLS_TMP_DIR/android-cmdline-tools/cmdline-tools/bin/sdkmanager" --sdk_root="$HOME/Library/Android/sdk" "cmdline-tools;latest"
```
Delete `ANDROID_TOOLS_TMP_DIR` after the command-line tools are installed.

Do not use the mutable Homebrew `android-commandlinetools` cask as an automated fallback. Use the versioned command-line tools archive above or a repository-approved, pinned installation source.

Linux package prerequisites, after explicit human approval for privileged
package changes: `unzip`, `wget`, and `openjdk-21-jdk` on Debian/Ubuntu-style
systems.

```bash
mkdir -p "$HOME/Android/Sdk/cmdline-tools/latest"
```

Windows PowerShell example:

```powershell
New-Item -ItemType Directory -Force "$env:LOCALAPPDATA\Android\Sdk\cmdline-tools\latest"
```
