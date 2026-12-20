---
security_profile: appium-local-workflows
owner: appium
id: appium.troubleshooting.profiles.uiautomator2

---

# UiAutomator2 Troubleshooting Profile

Base skill: `skills/troubleshooting/appium-troubleshooting/SKILL.md`

Use this profile when the failing session uses `appium:automationName` `UiAutomator2`.

- Keep scope on Android device visibility, `adb`, UiAutomator2 driver version, server logs, and app install/startup evidence.
- Load `contexts/tools/appium/troubleshooting/references/uiautomator2-session-startup.md` for session creation failures.
- Load `contexts/tools/appium/troubleshooting/references/uiautomator2-locators.md` for element lookup failures.
