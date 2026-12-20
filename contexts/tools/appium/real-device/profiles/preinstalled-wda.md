---
security_profile: appium-real-device-workflows
owner: appium
id: appium.real-device.profiles.preinstalled-wda

---

# Preinstalled WDA Profile

Base skill: `skills/configuration/xcuitest-real-device-config/SKILL.md`

Use this profile when the user wants Appium to launch an already installed WDA runner.

- Prefer iOS or tvOS 17+ for WebDriverAgent v13+ preinstalled flows.
- Confirm the installed WDA bundle ID and `.xctrunner` suffix expectations.
- Verify the app is signed and launchable before starting the Appium session.
