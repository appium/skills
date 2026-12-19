---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.references.wincore.wincore-decision-logic
name: "wincore-decision-logic"
description: "Resolve Windows host, WinCore installation, version and doctor blockers."
---

# WinCore setup decisions

Use the [official WinCore guide](https://appium.github.io/appium-wincore-driver/latest/getting-started/)
for supported Windows targets and runtime requirements.

- If the shell runs outside native Windows, resume on the Windows machine
  hosting the application. A remote client can connect to that server.
- If listing fails, resolve CLI, Appium home or project access first.
  Confirm absence with `appium driver list --installed` before installing.
- For Appium 4, install with `appium driver install wincore` (WinCore 4 or later).
  For Appium 3, use `appium driver install --source=npm appium-wincore-driver@3`.
  In local mode follow the local profile and use the project package manager
  for authorized dependencies. Keep Appium and the driver in the same project.
- For an unknown or mismatched version, verify the exact release with
  `npm view appium-wincore-driver@<version> engines peerDependencies`.
  Resolve conflicts with the user before changing either package.
  An existing `windows` driver does not satisfy the `wincore` check.
- If doctor evidence is unclear, inspect `appium driver doctor wincore` in
  the same mode. Treat execution errors and required fixes as blockers.
  Skip only explicitly unsupported checks. Repeat the environment helper
  before smoke verification.
