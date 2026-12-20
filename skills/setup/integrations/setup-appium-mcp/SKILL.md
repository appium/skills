---
name: setup-appium-mcp
description: Configure and verify the appium-mcp Model Context Protocol server on Windows, macOS or Linux in a client such as Codex or Cursor. Use for registration, startup, tool discovery and embedded or remote mode selection. Do not use for standalone Appium driver installation or existing WebDriver failures.
metadata:
  renma.id: skill.setup-appium-mcp
  renma.title: Appium MCP Setup
  renma.owner: appium
  renma.tags: '["setup","appium","mcp"]'
  renma.requires-context: '["contexts/tools/appium/mcp/setup.md"]'
  renma.optional-context: '["contexts/tools/appium/setup/references/node/node-decision-logic.md"]'
  renma.security-profile: appium-local-workflows
---

# Appium MCP setup

## Required inputs

Identify the MCP process host OS, client, user or project scope, existing server entry and
requested package version. Default to client-managed stdio. Resolve the
automation target only if the request includes device or backend readiness.
For example, “add appium-mcp to Codex” needs no device selection.

## Do not use for

Standalone driver installation belongs to the setup router. For a failing
WebDriver session after MCP discovery, use the matching driver guidance.

## Workflow

1. Load `contexts/tools/appium/mcp/setup.md`. Follow the Windows, macOS or Linux
   instructions for the actual server host. Inspect the selected client
   configuration and preserve an equivalent working entry. For local launches,
   compare Node and npm in the client environment with the package engines.
   Use the Node decision reference only if a runtime repair is needed.
2. Choose the transport and register only the requested server. Follow the
   client's config format and scope. Reload the client after changes.
3. Verify MCP initialization and tool discovery from the target client.
   If startup fails, check its executable path, runtime version, package
   availability and sanitized startup diagnostics before changing settings.
4. When requested, verify the selected embedded or remote prerequisites
   separately. Recheck the affected step after each fix.

## Safety constraints

- Preserve unrelated servers, environment entries and existing working versions.
  Ask before replacing a conflicting entry or installing optional components.
- Keep configuration values private. Do not expose a network listener,
  change device settings or start a session for a discovery check.
- Stop if a required client or scope remains ambiguous before writing settings.

## Completion criteria

Require a successful handshake and `appium_session_management` in the server's
tool list. Report host OS, client, scope, transport, package version, changes and
discovery evidence. A saved entry alone is insufficient. If a reload or
approval is pending, report the exact blocker. Report backend or session
readiness separately and only when verified.
