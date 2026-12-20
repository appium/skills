---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.profiles.gecko

---

# Gecko Setup Profile

Base skill: `skills/setup/drivers/setup-gecko/SKILL.md`

Use this profile for desktop Firefox automation through Appium Gecko Driver.

- Load Node.js and Gecko references.
- Validate Firefox availability, selected Firefox executable, Appium Gecko driver installation, GeckoDriver availability when required, and Gecko doctor or smoke checks.
- Account for Firefox release, ESR, Developer Edition, and Nightly executable names or app paths.
