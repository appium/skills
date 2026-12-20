---
security_profile: appium-local-workflows
owner: appium
id: appium.utilities.ios-package
name: ios-package
description: "Apple bundle platform and signing evidence"
---

# Apple bundle platform and signing evidence

For IPA files inspect archive names first. Select the single top-level
Payload app, excluding extensions and nested apps. Read its Info.plist
with an archive reader using the exact member name and bounded output.
Avoid wholesale extraction or following links outside the selected bundle.
If native binary inspection is unavailable, report that limitation.

For a local iOS app bundle, read individual keys with
`plutil -extract CFBundleIdentifier raw -o - "$app/Info.plist"`.
Also check CFBundleExecutable, MinimumOSVersion, UIDeviceFamily and
CFBundleSupportedPlatforms. Resolve the executable inside the bundle
and reject traversal or external links.

```sh
xcrun vtool -show-build "$executable"
xcrun lipo -archs "$executable"
codesign --verify --strict "$app"
```

Distinguish IOSSIMULATOR from IOS even for arm64. Compare minimum OS
and supported family with the selected runtime. A valid signature does
not establish device provisioning or trust. A simulator build does not
need a physical device profile. Keep missing platform or provisioning
evidence explicit and keep app signing separate from WDA signing.
