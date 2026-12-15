---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.references.appium-install
---

# Install the Appium server

Keep compatible installations. For a missing server or required upgrade,
resolve the exact `APPIUM_VERSION` using `contexts/tools/appium/setup-basics.md`.
Use only the selected command profile and the section for your shell.

## Global mode

Bash:

```bash
: "${APPIUM_VERSION:?Resolve exact APPIUM_VERSION using Appium Setup Basics}"
npm install -g "appium@$APPIUM_VERSION"
```

PowerShell (set `$env:APPIUM_VERSION` to the resolved exact version):

```powershell
if ([string]::IsNullOrWhiteSpace($env:APPIUM_VERSION)) { throw "Resolve exact APPIUM_VERSION using Appium Setup Basics" }
npm.cmd install -g "appium@$env:APPIUM_VERSION"
if ($LASTEXITCODE -ne 0) { throw "Appium installation failed" }
```

## Explicit local mode

Run from the target project root only when dependency changes are authorized.
Use the project's package manager. For npm projects use the following commands.

Bash:

```bash
: "${APPIUM_VERSION:?Resolve exact APPIUM_VERSION using Appium Setup Basics}"
npm install --save-dev "appium@$APPIUM_VERSION"
```

PowerShell (set `$env:APPIUM_VERSION` to the resolved exact version):

```powershell
if ([string]::IsNullOrWhiteSpace($env:APPIUM_VERSION)) { throw "Resolve exact APPIUM_VERSION using Appium Setup Basics" }
npm.cmd install --save-dev "appium@$env:APPIUM_VERSION"
if ($LASTEXITCODE -ne 0) { throw "Appium installation failed" }
```

## Verification

Confirm the resolved version with `appium -v` in global mode or
`npx --no-install appium -v` in local mode before driver installation.
