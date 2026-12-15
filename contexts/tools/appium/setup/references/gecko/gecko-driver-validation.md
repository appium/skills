---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.references.gecko.gecko-driver-validation
name: "gecko-driver-validation"
description: "Install and validate Appium Gecko driver and doctor behavior"

---

# gecko-driver-validation

## Install And List

For server installation or upgrade, follow `contexts/tools/appium/setup/references/appium-install.md`.
Use the selected profile to install only a missing driver.

```bash
appium driver install gecko
appium driver list --installed --json
```

The installed list must include `gecko`.

## Doctor

```bash
appium driver doctor gecko
```

Use `0 required fixes needed` as the pass/fail gate when doctor is supported.

If doctor is unsupported by the installed driver, report `not-supported` and continue only if install/list, Firefox availability, and smoke checks pass.
