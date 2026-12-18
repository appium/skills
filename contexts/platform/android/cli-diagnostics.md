---
security_profile: appium-local-workflows
owner: appium
id: platform.android.cli-diagnostics
---

# Compare a native lookup with Android CLI

Use this when the expected element is missing from UiAutomator2 source.
Keep the original lookup, XML, context, screenshot and timestamp. Use the
same app build, screen state and display settings for both runs.

## Separate instrumentation runs

`android layout` can install and start a helper on the device. On an API 36
emulator with Android CLI 1.1.17205650 and UiAutomator2 8.7.3, four layout
requests failed during a session while Appium still found the element.
The CLI helper also remained active after the requests.

Use a disposable target without another automation owner. If reusing a
device, finish only your own test session first and restore the screen.
Never interrupt another session to collect this optional evidence.

## Compare the same element

Select the authorized serial from `adb devices -l` and set `SERIAL`.
Keep screenshots and layout data private. These examples use a POSIX shell.

```sh
android --no-metrics layout --device "$SERIAL" --full
```

Check for valid JSON and the expected package. Compare `resource-id`,
`content-desc`, text and bounds against Appium XML. If only CLI exposes
the node, check visibility, window selection and source filtering. If
neither does, check screen state, accessibility and Compose semantics.
An instrumentation error or empty response is inconclusive.

For an authorized tap, replace the example with a unique exact ID from
the JSON. Plain string selectors can match substrings.

```sh
android --no-metrics input tap --device "$SERIAL" 'id=/^editor$/'
android --no-metrics layout --device "$SERIAL" --flat
```

Verify the expected change, such as `FOCUSED` for an editable field.
An empty results array does not confirm success.

## Return to Appium

On a disposable device, discard the test instance or release the CLI
helper before starting UiAutomator2. For the version above, confirm
`adb -s "$SERIAL" shell pm list instrumentation` identifies
`com.android.cli.interact.instrumentation` and that this run owns it.
Only then use `adb -s "$SERIAL" shell am force-stop com.android.cli.interact.instrumentation`.
This also recovered a stale CLI connection after an instrumentation error.
If ownership is unclear, leave it alone and report the conflict.

Recreate the screen and retry the original Appium lookup in a fresh
session. Record the two outcomes separately.
