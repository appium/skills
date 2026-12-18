---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.references.android.android-device-emulator-validation
name: "android-device-emulator-validation"
description: "Validate Android device inventory, create an emulator only when needed, and capture final evidence"

---

# android-device-emulator-validation

## Device And Emulator Inventory

Run:

```bash
node tools/appium/setup/scripts/check-android-env.mjs --format summary --report auto
```

Use `checks.devices`, `checks.avds`, `summary.connectedDeviceCount`, and `summary.avdCount`.

In managed sandboxes, `adb devices -l` can fail while starting the ADB daemon with a smartsocket error such as `could not install *smartsocket* listener: Operation not permitted`. Treat that as an expected sandbox limitation when `adb version`, Appium doctor, SDK package checks, and `emulator -list-avds` otherwise pass. Re-run `adb devices -l` outside the sandbox for final device inventory evidence before claiming host-level device visibility.

Skip emulator creation when either condition is true:

- `adb devices` shows at least one `device` entry.
- `emulator -list-avds` is non-empty.

## Create Emulator When Needed

macOS/Linux:

```bash
ARCH=$(uname -m)
if [ "$ARCH" = "arm64" ] || [ "$ARCH" = "aarch64" ]; then
  PRIMARY_ARCH="arm64-v8a"
  FALLBACK_ARCH="x86_64"
else
  PRIMARY_ARCH="x86_64"
  FALLBACK_ARCH="arm64-v8a"
fi

# Normalize Android CLI and legacy sdkmanager IDs before selecting an image.
IMAGES=$(sdkmanager --list | awk '{print $1}' | tr '/' ';')
for IMAGE_ARCH in "$PRIMARY_ARCH" "$FALLBACK_ARCH"; do
  LATEST_API=$(printf '%s\n' "$IMAGES" | awk -F';' -v arch="$IMAGE_ARCH" '
    $1 == "system-images" && $2 ~ /^android-[0-9]+$/ && $3 == "google_apis" && $4 == arch {
      sub(/^android-/, "", $2)
      print $2
    }' | sort -n | tail -1)
  if [ -n "$LATEST_API" ]; then break; fi
done
# Stop here if no matching stable image was listed.
IMAGE="system-images;android-${LATEST_API:?No matching system image};google_apis;${IMAGE_ARCH}"
sdkmanager "$IMAGE"
avdmanager create avd -n "api${LATEST_API}-google-${IMAGE_ARCH}" -k "$IMAGE" --device "pixel"
emulator -list-avds
```

Windows should use the same ordering: native architecture first, fallback architecture second, install the selected `google_apis` image, then create a Pixel AVD with `avdmanager`.

## Final Validation

Run `node tools/appium/setup/scripts/check-android-env.mjs --format summary --report auto` and require `summary.requiredOk: true`. Report any false `installed` field, missing recommended PATH entry, connected device count, and AVD count.
