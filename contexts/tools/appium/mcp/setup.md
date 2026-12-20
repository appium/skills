---
security_profile: appium-local-workflows
owner: appium
id: appium.mcp.setup
name: "appium-mcp-setup"
description: "Configure and verify Appium MCP clients on Windows, macOS and Linux."
---

# Appium MCP client setup

Follow the [Appium MCP guide](https://github.com/appium/appium-mcp#readme)
for the selected release. Distinguish the MCP process host from the device
host. A Linux client can use an existing iOS backend on a Mac.

## Select the runtime

For a local process, check `node -v` and `npm -v` where the client will start
it. Compare with `npm view appium-mcp@<version> engines bin --json` or the
installed manifest. Reuse a compatible installation. Resolve a new release
once and pin the exact version. For example, 3.2.0 requires npm 10+ and
Node `>=22.23.4 <23 || >=24.22.1 <25 || >=26.12.1`.

| Process host | Locate executables | Launch considerations |
| --- | --- | --- |
| Windows | PowerShell `Get-Command node.exe,npm.cmd,npx.cmd` | Prefer direct Node below for clients that cannot execute command shims. Use `npm.cmd` in PowerShell. |
| macOS | `command -v node npm npx` | Finder-launched clients may lack the shell PATH. Resolve absolute paths for the active Homebrew or version manager installation. |
| Linux | `command -v node npm npx` | Check the desktop or service user's environment. In WSL use Linux Node, SDK and paths when running the server inside WSL. |

## Client-managed stdio

Merge only the named entry. For clients using an `mcpServers` map with
working npx, a pinned example is

```json
{
  "mcpServers": {
    "appium-mcp": {
      "command": "npx",
      "args": ["-y", "appium-mcp@3.2.0"]
    }
  }
}
```

First launch can download the package. Use this mode for authorized installs.
For Codex user scope, inspect `codex mcp list` first. For a new entry use
`codex mcp add appium-mcp -- npx -y appium-mcp@3.2.0`.
Use the client's own schema for project settings.

For direct Node on any OS, reuse a local package or install with
`npm install --prefix "<dedicated-directory>" appium-mcp@3.2.0` in an
approved user-writable directory. Set command to the absolute Node executable
and args to a one-element array containing the absolute package bin path.
Resolve the `appium-mcp` entry in the installed package's `bin` mapping
relative to the directory containing its package.json under node_modules.
Verify both files exist. Use native paths, escape Windows backslashes in JSON
and keep paths containing spaces in one argument.

For a new Codex user entry with an existing package, run from the dedicated
installation directory. Resolve the package entry point on the same host.

macOS and Linux (POSIX shell)

```sh
node_bin="$(node -p 'process.execPath')" &&
entry="$(node -p "require('node:path').resolve('node_modules/appium-mcp', require('./node_modules/appium-mcp/package.json').bin['appium-mcp'])")" &&
test -f "$entry" &&
codex mcp add appium-mcp -- "$node_bin" "$entry"
```

Windows (PowerShell)

```powershell
$nodeBin = (Get-Command node.exe -ErrorAction Stop).Source
$packageDir = (Resolve-Path ./node_modules/appium-mcp -ErrorAction Stop).Path
$manifest = Get-Content (Join-Path $packageDir 'package.json') -Raw | ConvertFrom-Json
$entry = (Resolve-Path (Join-Path $packageDir $manifest.bin.'appium-mcp') -ErrorAction Stop).Path
codex mcp add appium-mcp -- $nodeBin $entry
```

## Existing HTTP transport

For a supplied MCP endpoint, configure its full Streamable HTTP URL instead
of launching a local process. For example, use
`codex mcp add appium-mcp --url <mcp-endpoint>` for a new Codex entry.
Confirm the trusted operator's port and path. The 3.2.0 `--httpStream`
default path is `/sse` on port 8080. Preserve origin restrictions.
The WebDriver URL belongs to session management, never to this transport field.

## Verify discovery

Reconnect or reload the client. Confirm the initialize response identifies
Appium MCP and request `tools/list` from that server. Check for
`appium_session_management` without calling it. A connected server and its
tool list in the client provide equivalent evidence. For stdio timeouts,
inspect stderr, check the client PATH and first-run download, and keep stdout
reserved for MCP messages. An idle process alone proves no handshake.

## Optional backend readiness

- Embedded Android on Windows, macOS or Linux uses bundled UiAutomator2.
  Check Java, SDK platform and build tools, `ANDROID_HOME` and
  `adb devices -l` in the server environment. Verify authorization and
  Linux USB access when relevant.
- Embedded iOS requires macOS and bundled XCUITest. Check Xcode selection,
  simulator availability or device trust and WebDriverAgent signing.
  Neither embedded mode requires a standalone Appium server or global drivers.
- For an existing WebDriver backend, the remote host owns the drivers and
  devices. Supply `remoteServerUrl` when creating or attaching a session.
  Use this route for `platform=general`.
- Add `CAPABILITIES_CONFIG` only for requested presets. Use an absolute path
  readable by the server process. Keep private values out of reports.
