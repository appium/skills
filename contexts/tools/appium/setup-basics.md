---
security_profile: appium-local-workflows
owner: appium
id: appium.setup.basics
status: stable
source: contexts/tools/appium/setup-basics.md
optional_context:
  - contexts/tools/appium/setup/references/appium-install.md
  - contexts/tools/appium/setup/references/node/node-decision-logic.md
  - contexts/tools/appium/setup/references/node/node-version-manager-setup.md
  - contexts/tools/appium/setup/references/node/node-npm-health.md
  - contexts/tools/appium/setup/references/node/node-validation-evidence.md

---

# Appium Setup Basics

## Goal

Prepare the shared Appium setup baseline by validating the active Node.js runtime, npm availability, registry connectivity, command mode, and engine compatibility needed by Appium setup workflows.

## Routing

Start with the read-only readiness helper, or reuse equivalent current-run
evidence from the calling driver helper:

```bash
node tools/appium/setup/scripts/check-node-env.mjs --format summary --report auto
```

If Node is missing and the helper cannot run, use shell detection as evidence.
Load only the references needed for failed or unresolved checks:

- `contexts/tools/appium/setup/references/node/node-decision-logic.md` when Node,
  npm, or engine compatibility needs repair; read it before making changes.
- `contexts/tools/appium/setup/references/node/node-version-manager-setup.md`
  when Node must be installed or switched.
- `contexts/tools/appium/setup/references/node/node-npm-health.md` for npm,
  registry, or Windows PowerShell policy failures.
- `contexts/tools/appium/setup/references/node/node-validation-evidence.md`
  when the helper's evidence needs interpretation.

## Driver environment results

- When `summary.requiredOk` passes, skip repair references. For drivers with
  doctor checks, reuse successful `doctorEvidence` with the
  `0 required fixes needed` line. Run doctor directly in the selected mode
  only for missing or invalidated evidence.
- On failure, `nextActions` identifies the first blocker by `id`, explains the
  `reason`, and names the relevant `context`. Check the evidence and read the driver
  decision logic before making changes. A failed listing cannot establish
  that a driver is missing.
  For a confirmed server install or upgrade, read
  `contexts/tools/appium/setup/references/appium-install.md` after version
  selection. Load the matching example only if needed.
- After an authorized fix, use `recheck` to identify affected checks. Refresh
  them and any other invalidated evidence through the driver helper before
  smoke. Run separate commands only for evidence the helper cannot provide.
- If evidence is inconclusive, inspect the relevant check in `diagnosticsPath`.
  If a required check remains unresolved, report `blocked` with evidence and
  the next action. Guidance never grants permission or replaces a required gate.

## Appium Version Selection

Keep an existing compatible Appium installation. When installation or an upgrade
is needed, resolve `APPIUM_VERSION` to an exact version before running an install:

1. Honor an explicit user version or project policy. Inspect the target project's
   dependency manifest, lockfile, and setup documentation for an Appium pin; do
   not treat this skills repository as the target project by default.
2. If a project range is specified, use its compatible locked version, or resolve
   an exact version within that range from npm package metadata.
3. When neither the user nor the project specifies a version and project policy
   permits installation, select the latest stable Appium 4.x release compatible
   with all selected drivers and the host Node/npm versions. Resolve it from
   current npm package metadata and record the exact version and source.
4. If pins conflict, compatibility cannot be established, or project policy
   requires an approval not yet given, report the specific blocker and needed
   decision. Do not invent an approved version or silently replace a pin.

In local mode, dependency-file changes still require authorization under the
local command profile. Resolving a version does not authorize an unrelated upgrade.

For an Appium 4 target, check the exact server package's `engines` and each
selected driver's `peerDependencies.appium` before installation. Appium 4.0.2
requires Node `^22.22.2 || ^24.15.0 || >=26.0.0` and npm `>=10`. The Node
helper's `nodeMajorAtLeast20` check alone cannot establish compatibility.

## Completion Criteria

- `node -v` succeeds.
- Active Node major version is `>= 20`.
- `npm -v` succeeds.
- `npm ping` succeeds or a registry/network problem is explicitly reported.
- Any calling Appium driver skill's Node engine requirements are satisfied.
- On Windows, npm PowerShell script policy errors are repaired with CurrentUser scope only.

## Evidence To Report

Report Node and npm versions, registry connectivity, and any compatibility
issue. Include host, executable paths, version manager, and registry details
only when requested or relevant to a failure.

## Constraints

Prefer maintained LTS Node versions and user-space installs. Require explicit human approval before any privileged elevation. Use global npm/Appium mode unless the user explicitly asks for local `npx` mode.
