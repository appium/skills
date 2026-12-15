---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.references.espresso.espresso-driver-install
name: "espresso-driver-install"
description: "Install and verify the Appium Espresso driver in the selected command mode"

---

# espresso-driver-install

## Install

For server installation or upgrade, follow `contexts/tools/appium/setup/references/appium-install.md`.
Use the selected profile to install only a missing driver.

```bash
appium driver install espresso
```

If already installed, continue to verification.

## Verify

```bash
appium -v
appium driver list --installed --json
```

The driver is present when JSON or text fallback includes `espresso`.
