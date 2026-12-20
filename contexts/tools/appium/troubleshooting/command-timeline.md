---
security_profile: appium-local-workflows
owner: appium
id: appium.troubleshooting.command-timeline
name: command-timeline
description: "Correlate one Appium command across logs"
---

# Correlate one Appium command across logs

Match session alias, request route, command order and time window. For a
failed new session without an ID, use the server instance, request start
and driver prefix. Separate parallel workers. A proxied WDA or UiAutomator2
session ID may differ from the outer session. Require an explicit proxy
mapping or an unambiguous command sequence before joining streams.

- Pair incoming HTTP requests with their final responses. Inspect the W3C
  error and message as well as status. A successful response with a failed
  assertion needs UI evidence of the expected state.
- Follow proxy destinations. For native iOS inspect WDA or xcodebuild
  diagnostics. For native Android check the device server and logcat. For
  web contexts inspect the browser driver or remote debugger boundary.
- If no downstream call appears, check routing, validation and log coverage.
  If a client timed out first, look for a late response before concluding
  the server failed. Keep wall time and monotonic durations separate.
- A missing element during polling can be expected. Check the final wait
  outcome. A later invalid session error during cleanup can obscure the
  original failure.

For a session that returns 200 but opens the wrong screen, separate
these observations in the timeline.

1. Did the driver launch the requested activity or skip it because a
   process was already running with noReset? A start command for the
   Appium Settings helper does not prove that the target launched.
2. Compare the target's app state with the current package at lookup time.
   A background process and a foreground launcher can coexist.
3. Check the active window in the source. A system dialog can cover the
   right foreground package. Record its owner independently and avoid
   attributing an unrelated app's failure to the target.

Example with relative server times and stable aliases.

```text
+00s A  POST /element -> no such element
+01s B  POST /session -> session not created
+02s A  POST /element -> success
+03s A  POST /element/E/click -> proxy connection refused
+05s A  DELETE /session -> invalid session id
```

For A the lookup recovered. Investigate backend reachability at +03s.
The excerpt cannot distinguish a crashed backend from a lost transport.
Check backend liveness and forwarding evidence around that request.
