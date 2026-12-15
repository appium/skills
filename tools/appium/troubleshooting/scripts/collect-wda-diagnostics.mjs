#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { guidance, redactCredentials, reportingOptions, writeReport } from "../../setup/scripts/reporting.mjs";

const RELEVANT_LOG_PATTERN =
  /WebDriverAgent|xcodebuild|Proxying|timed out|ECONNREFUSED|Signing for|ApplicationVerificationFailed|provisioning profile|ServerURLHere|DerivedData/i;

export function sanitizeDiagnosticText(value) {
  return redactCredentials(value)
    .replace(
      /\b(DEVELOPMENT_TEAM|xcodeOrgId)(?:\\?["'])?\s*[=:]\s*(?:\\?["'])?[A-Za-z0-9]{10}\b(?:\\?["'])?/g,
      "$1=<redacted-team-id>",
    )
    .replace(/(Apple Development|Apple Distribution|iPhone Developer|iPhone Distribution):\s*[^\n"')]*/g, "$1: <redacted-identity>")
    .replace(/\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g, "<redacted-udid>")
    .replace(/\b[0-9a-fA-F]{8}-[0-9a-fA-F]{16}\b/g, "<redacted-udid>")
    .replace(/\b[0-9a-fA-F]{40}\b/g, "<redacted-udid>");
}

function sanitizeUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.username || parsed.password) {
      parsed.username = "";
      parsed.password = "";
    }
    for (const key of [...parsed.searchParams.keys()]) {
      if (/^(?:token|key|password|secret)$/i.test(key)) {
        parsed.searchParams.set(key, "<redacted>");
      }
    }
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return sanitizeDiagnosticText(rawUrl).replace(/\/$/, "");
  }
}

function buildWdaStatusUrl(rawUrl) {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("WDA URL must use http:// or https://");
  }
  let end = parsed.pathname.length;
  while (end > 0 && parsed.pathname.charCodeAt(end - 1) === 47) end -= 1;
  const basePath = parsed.pathname.slice(0, end);
  parsed.pathname = basePath.endsWith("/status") ? basePath : `${basePath}/status`;
  parsed.hash = "";
  return parsed.toString();
}

export function parseWdaDiagnosticArgs(args = process.argv.slice(2)) {
  const options = {
    appiumLog: "",
    derivedData: "",
    wdaUrl: "",
    timeoutMs: 5000,
    maxLines: 50,
  };

  for (let i = 0; i < args.length; i += 1) {
    const [flag, ...rest] = args[i].split("=");
    const nextValue = () => {
      const value = rest.length ? rest.join("=") : args[++i];
      if (!value || value.startsWith("--")) {
        throw new Error(`${flag} requires a value`);
      }
      return value;
    };

    if (flag === "--appium-log") {
      options.appiumLog = path.resolve(nextValue());
    } else if (flag === "--derived-data") {
      options.derivedData = path.resolve(nextValue());
    } else if (flag === "--wda-url") {
      options.wdaUrl = nextValue();
    } else if (flag === "--timeout-ms") {
      const parsed = Number.parseInt(nextValue(), 10);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error("--timeout-ms must be a positive integer");
      }
      options.timeoutMs = parsed;
    } else if (flag === "--max-lines") {
      const parsed = Number.parseInt(nextValue(), 10);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error("--max-lines must be a positive integer");
      }
      options.maxLines = parsed;
    } else {
      throw new Error(
        "Usage: collect-wda-diagnostics.mjs [--appium-log path] [--derived-data path] [--wda-url url] [--timeout-ms ms] [--max-lines count] [--format summary|full] [--report path]",
      );
    }
  }

  return options;
}

const UNQUOTED_PATH_START_DELIMITERS = new Set([
  " ",
  "\t",
  "\r",
  "\n",
  '"',
  "'",
  "`",
  "=",
  ":",
  "(",
  ")",
  "[",
  "]",
  "{",
  "}",
  "<",
  ">",
  ",",
  ";",
]);
const UNQUOTED_PATH_END_DELIMITERS = new Set([
  " ",
  "\t",
  "\r",
  "\n",
  '"',
  "'",
  "`",
  ":",
  ",",
  ";",
  "<",
  ">",
]);
const EMBEDDED_PATH_OR_QUOTE = /[\s=](?:["'`]|[\\/]|[A-Za-z]:[\\/]|(?:~|\.\.?)[\\/]|-[A-Za-z]{2,})/;

function isRootedPathStart(str, index) {
  const ch = str[index];
  if (ch === "/") return str[index + 1] !== "/";
  if ((ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z")) {
    return str[index + 1] === ":" && (str[index + 2] === "/" || str[index + 2] === "\\");
  }
  return false;
}

function isWdaNameChar(code) {
  return (
    (code >= 48 && code <= 57) ||
    (code >= 65 && code <= 90) ||
    (code >= 97 && code <= 122) ||
    code === 45 ||
    code === 46 ||
    code === 95
  );
}

function extractRootedWdaPath(raw, isQuoted) {
  if (!isRootedPathStart(raw, 0)) return null;
  const embeddedIdx = isQuoted ? raw.search(EMBEDDED_PATH_OR_QUOTE) : -1;
  let searchFrom = 1;
  while (searchFrom < raw.length) {
    const ddIdx = raw.indexOf("DerivedData", searchFrom);
    if (ddIdx === -1) return null;
    if (embeddedIdx !== -1 && embeddedIdx < ddIdx) return null;
    const prev = raw[ddIdx - 1];
    const afterDd = ddIdx + 11;
    const sep = raw[afterDd];
    if (
      (prev === "/" || prev === "\\") &&
      (sep === "/" || sep === "\\") &&
      raw.startsWith("WebDriverAgent-", afterDd + 1)
    ) {
      const nameStart = afterDd + 16;
      let nameEnd = nameStart;
      while (nameEnd < raw.length && isWdaNameChar(raw.charCodeAt(nameEnd))) nameEnd += 1;
      let cleanEnd = nameEnd;
      while (cleanEnd > nameStart && raw.charCodeAt(cleanEnd - 1) === 46) cleanEnd -= 1;
      if (
        cleanEnd > nameStart &&
        (!isQuoted || nameEnd === raw.length || raw[nameEnd] === "/" || raw[nameEnd] === "\\")
      ) {
        return raw.slice(0, cleanEnd);
      }
    }
    searchFrom = afterDd;
  }
  return null;
}

function extractDerivedDataPaths(line) {
  if (!line.includes("DerivedData") || !line.includes("WebDriverAgent-")) return [];
  const paths = [];
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '"' || ch === "'") {
      const closeIdx = line.indexOf(ch, i + 1);
      if (closeIdx !== -1) {
        const candidate = extractRootedWdaPath(line.slice(i + 1, closeIdx), true);
        if (candidate) {
          paths.push(candidate);
          i = closeIdx + 1;
          continue;
        }
      }
      i += 1;
      continue;
    }
    if ((i === 0 || UNQUOTED_PATH_START_DELIMITERS.has(line[i - 1])) && isRootedPathStart(line, i)) {
      let end = i + (ch === "/" ? 1 : 3);
      while (end < line.length && !UNQUOTED_PATH_END_DELIMITERS.has(line[end])) end += 1;
      const candidate = extractRootedWdaPath(line.slice(i, end), false);
      if (candidate) paths.push(candidate);
      i = end;
      continue;
    }
    i += 1;
  }
  return paths;
}

function parseAppiumWdaLogInternal(text, maxLines = 50) {
  const lines = String(text || "").split(/\r?\n/);
  const proxiedWdaUrls = new Set();
  const serverUrlsFromLog = new Set();
  const derivedDataPaths = new Set();
  const matchedLines = [];
  const failureSignals = {
    signingError: false,
    xcodebuildFailed: false,
    proxyFailure: false,
  };

  for (const line of lines) {
    if (!line.trim()) continue;

    for (const match of line.matchAll(/Proxying\s+\[[^\]]+\]\s+to\s+\[[A-Z]+\s+(https?:\/\/[^\s\]]+)\]/gi)) {
      try {
        const parsed = new URL(match[1]);
        proxiedWdaUrls.add(sanitizeUrl(parsed.origin));
      } catch {
        // Ignore malformed URLs in log lines.
      }
    }

    for (const match of line.matchAll(/ServerURLHere->(https?:\/\/[^\s<]+)<-ServerURLHere/g)) {
      serverUrlsFromLog.add(sanitizeUrl(match[1]));
    }

    for (const derivedPath of extractDerivedDataPaths(line)) {
      derivedDataPaths.add(derivedPath);
    }

    if (/Signing for .* requires a development team|No profiles for .* were found|ApplicationVerificationFailed|unable to find usable provisioning profile|Code Signing Error/i.test(line)) {
      failureSignals.signingError = true;
    }
    if (/xcodebuild failed with code|TEST BUILD FAILED|Testing failed:/i.test(line)) {
      failureSignals.xcodebuildFailed = true;
    }
    if (/Could not proxy command to the remote server|ECONNREFUSED|socket hang up|timed out waiting for WebDriverAgent/i.test(line)) {
      failureSignals.proxyFailure = true;
    }

    if (RELEVANT_LOG_PATTERN.test(line)) {
      matchedLines.push(sanitizeDiagnosticText(line.trim()));
    }
  }

  const rawDerivedDataPaths = [...derivedDataPaths];
  return {
    rawDerivedDataPaths,
    report: {
      proxiedWdaUrls: [...proxiedWdaUrls],
      serverUrlsFromLog: [...serverUrlsFromLog],
      derivedDataPaths: rawDerivedDataPaths.map((item) => sanitizeDiagnosticText(item)),
      failureSignals,
      matchedLines: matchedLines.slice(-maxLines),
    },
  };
}

export function parseAppiumWdaLog(text, maxLines = 50) {
  return parseAppiumWdaLogInternal(text, maxLines).report;
}

function collectWdaLogFiles(rootDir, maxDepth = 5) {
  if (!rootDir || !existsSync(rootDir)) return [];
  const results = [];

  function visit(currentDir, depth) {
    if (depth > maxDepth) return;
    let entries;
    try {
      entries = readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name.endsWith(".xcresult")) {
          results.push({ path: fullPath, type: "xcresult", mtimeMs: safeMtime(fullPath) });
        } else {
          visit(fullPath, depth + 1);
        }
      } else if (
        entry.isFile() &&
        (/StandardOutputAndStandardError.*\.txt$/i.test(entry.name) ||
          /Session-WebDriverAgentRunner-.*\.log$/i.test(entry.name) ||
          /WebDriverAgent.*\.(?:log|txt)$/i.test(entry.name))
      ) {
        results.push({ path: fullPath, type: "log", mtimeMs: safeMtime(fullPath) });
      }
    }
  }

  visit(rootDir, 0);
  return results.sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function safeMtime(targetPath) {
  try {
    return statSync(targetPath).mtimeMs;
  } catch {
    return 0;
  }
}

export function inspectDerivedDataWda(derivedDataInput, discoveredPaths = [], maxLines = 50, includeDefault = true) {
  const defaultDerivedData = path.join(os.homedir(), "Library/Developer/Xcode/DerivedData");
  const candidateRoots = [];

  if (derivedDataInput) {
    candidateRoots.push(derivedDataInput);
  } else {
    for (const discovered of discoveredPaths) {
      candidateRoots.push(discovered);
    }
    if (includeDefault && existsSync(defaultDerivedData)) {
      candidateRoots.push(defaultDerivedData);
    }
  }

  const wdaDirectories = [];
  for (const root of candidateRoots) {
    if (!existsSync(root)) continue;
    const baseName = path.basename(root);
    if (/^WebDriverAgent(?:-|$)/i.test(baseName) || existsSync(path.join(root, "Logs/Test"))) {
      wdaDirectories.push(root);
      continue;
    }
    try {
      for (const entry of readdirSync(root, { withFileTypes: true })) {
        if (entry.isDirectory() && !entry.isSymbolicLink() && /^WebDriverAgent-/i.test(entry.name)) {
          wdaDirectories.push(path.join(root, entry.name));
        }
      }
    } catch {
      // Ignore unreadable directories.
    }
  }

  const uniqueWdaDirs = [...new Set(wdaDirectories)].sort((a, b) => safeMtime(b) - safeMtime(a));
  const seenArtifacts = new Set();
  const artifacts = uniqueWdaDirs
    .flatMap((dir) =>
      collectWdaLogFiles(existsSync(path.join(dir, "Logs/Test")) ? path.join(dir, "Logs/Test") : dir),
    )
    .filter((item) => {
      if (seenArtifacts.has(item.path)) return false;
      seenArtifacts.add(item.path);
      return true;
    })
    .sort((a, b) => (b.mtimeMs - a.mtimeMs) || a.path.localeCompare(b.path));
  const logFiles = artifacts.filter((item) => item.type === "log");
  const xcresultBundles = artifacts.filter((item) => item.type === "xcresult");

  let latestLogExcerpt = [];
  const serverUrlsFromWdaLog = new Set();
  const failureSignals = {
    signingError: false,
    xcodebuildFailed: false,
    proxyFailure: false,
  };

  if (logFiles.length > 0) {
    try {
      const content = readFileSync(logFiles[0].path, "utf8");
      const parsed = parseAppiumWdaLog(content, maxLines);
      latestLogExcerpt = parsed.matchedLines.length > 0
        ? parsed.matchedLines
        : content
            .split(/\r?\n/)
            .filter((line) => line.trim())
            .slice(-maxLines)
            .map((line) => sanitizeDiagnosticText(line.trim()));
      for (const url of parsed.serverUrlsFromLog) {
        serverUrlsFromWdaLog.add(url);
      }
      failureSignals.signingError = parsed.failureSignals.signingError;
      failureSignals.xcodebuildFailed = parsed.failureSignals.xcodebuildFailed;
      failureSignals.proxyFailure = parsed.failureSignals.proxyFailure;
    } catch {
      // Ignore unreadable log files.
    }
  }

  return {
    inspectedRoots: candidateRoots.map((item) => sanitizeDiagnosticText(item)),
    wdaDirectories: uniqueWdaDirs.map((item) => sanitizeDiagnosticText(item)),
    logFiles: logFiles.map((item) => sanitizeDiagnosticText(item.path)),
    xcresultBundles: xcresultBundles.map((item) => sanitizeDiagnosticText(item.path)),
    serverUrlsFromWdaLog: [...serverUrlsFromWdaLog],
    failureSignals,
    latestLogExcerpt,
  };
}

export async function probeWdaStatus(wdaUrl, timeoutMs = 5000) {
  let statusUrl;
  try {
    statusUrl = buildWdaStatusUrl(wdaUrl);
  } catch (error) {
    const sanitizedInput = sanitizeUrl(wdaUrl);
    return {
      command: `GET ${sanitizedInput}`,
      url: sanitizedInput,
      ok: false,
      httpOk: false,
      ready: null,
      status: null,
      stdout: "",
      stderr: "",
      error: sanitizeDiagnosticText(error.message),
    };
  }
  const sanitizedStatusUrl = sanitizeUrl(statusUrl);
  try {
    const response = await fetch(statusUrl, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await response.text();
    let payload = null;
    try {
      payload = JSON.parse(text);
    } catch {
      // Non-JSON response body.
    }
    const httpOk = response.ok;
    const valueObject =
      payload &&
      typeof payload === "object" &&
      !Array.isArray(payload) &&
      typeof payload.value === "object" &&
      payload.value !== null &&
      !Array.isArray(payload.value)
        ? payload.value
        : null;
    const explicitReady = valueObject && typeof valueObject.ready === "boolean" ? valueObject.ready : null;
    const state =
      valueObject && typeof valueObject.state === "string" && valueObject.state.trim()
        ? valueObject.state.trim()
        : null;
    const osName =
      valueObject && typeof valueObject.os?.name === "string" && valueObject.os.name.trim()
        ? valueObject.os.name.trim()
        : null;
    const normalizedState = state ? state.toLowerCase() : null;
    const ready =
      httpOk && valueObject
        ? explicitReady !== null
          ? explicitReady
          : normalizedState === "success" || normalizedState === "ready"
            ? true
            : null
        : null;
    const ok = Boolean(httpOk && valueObject && ready === true);
    const statusSummary = {};
    if (explicitReady !== null) statusSummary.ready = explicitReady;
    if (state !== null) statusSummary.state = state;
    if (osName !== null) statusSummary.os = osName;
    const hasStatusSummary = Object.keys(statusSummary).length > 0;
    return {
      command: `GET ${sanitizedStatusUrl}`,
      url: sanitizedStatusUrl,
      ok,
      httpOk,
      ready,
      status: response.status,
      stdout: httpOk && valueObject && hasStatusSummary ? sanitizeDiagnosticText(JSON.stringify(statusSummary)) : "",
      stderr: httpOk && valueObject && hasStatusSummary ? "" : sanitizeDiagnosticText(text.slice(0, 400) || `HTTP ${response.status}`),
    };
  } catch (error) {
    return {
      command: `GET ${sanitizedStatusUrl}`,
      url: sanitizedStatusUrl,
      ok: false,
      httpOk: false,
      ready: null,
      status: null,
      stdout: "",
      stderr: "",
      error: sanitizeDiagnosticText(error.message),
    };
  }
}

// A successful collection can still contain failures from a previous run.
// Prefer explicit input and live probe errors over historical log signals.
export function wdaGuidance({ inputsOk, wdaStatusOk, wdaStatusHttpOk, failureSignals }) {
  const context = "contexts/tools/appium/troubleshooting/references/xcuitest-troubleshooting.md";
  if (!inputsOk) {
    return guidance("check-wda-inputs", "Confirm the requested log or DerivedData path and available evidence.",
      context, "wda-diagnostics");
  }
  if (wdaStatusOk === false) {
    return wdaStatusHttpOk
      ? guidance("check-wda-readiness", "The HTTP response did not confirm WDA readiness.", context, "wda-status")
      : guidance("check-wda-endpoint", "Verify the selected endpoint and port forwarding.", context, "wda-status");
  }
  if (failureSignals.signingError) {
    return guidance("check-wda-signing", "Match signing evidence to the failing build before changing anything.",
      context, "wda-build");
  }
  if (failureSignals.xcodebuildFailed) {
    return guidance("check-wda-build", "Identify the first Xcode error for the failing build.", context, "wda-build");
  }
  if (failureSignals.proxyFailure) {
    return guidance("check-wda-proxy", "Compare the failed proxy target with the intended WDA endpoint.",
      context, "wda-proxy");
  }
  return guidance();
}

export async function collectWdaDiagnostics(options = {}) {
  const {
    appiumLog = "",
    derivedData = "",
    wdaUrl = "",
    timeoutMs = 5000,
    maxLines = 50,
  } = options;

  let appiumLogReport = {
    provided: Boolean(appiumLog),
    exists: false,
    proxiedWdaUrls: [],
    serverUrlsFromLog: [],
    derivedDataPaths: [],
    failureSignals: {
      signingError: false,
      xcodebuildFailed: false,
      proxyFailure: false,
    },
    matchedLines: [],
  };

  let rawDerivedDataPaths = [];
  if (appiumLog && existsSync(appiumLog) && statSync(appiumLog).isFile()) {
    const raw = readFileSync(appiumLog, "utf8");
    const parsed = parseAppiumWdaLogInternal(raw, maxLines);
    rawDerivedDataPaths = parsed.rawDerivedDataPaths;
    appiumLogReport = {
      provided: true,
      exists: true,
      ...parsed.report,
    };
  }

  const derivedDataReport = inspectDerivedDataWda(
    derivedData,
    rawDerivedDataPaths,
    maxLines,
    // A status-only probe should not read historical Xcode logs.
    !wdaUrl || Boolean(appiumLog),
  );

  const wdaStatus = wdaUrl ? await probeWdaStatus(wdaUrl, timeoutMs) : null;

  const combinedSignals = {
    signingError: appiumLogReport.failureSignals.signingError || derivedDataReport.failureSignals.signingError,
    xcodebuildFailed: appiumLogReport.failureSignals.xcodebuildFailed || derivedDataReport.failureSignals.xcodebuildFailed,
    proxyFailure: appiumLogReport.failureSignals.proxyFailure || derivedDataReport.failureSignals.proxyFailure,
  };

  const serverUrls = [
    ...new Set([
      ...appiumLogReport.proxiedWdaUrls,
      ...appiumLogReport.serverUrlsFromLog,
      ...derivedDataReport.serverUrlsFromWdaLog,
    ]),
  ];

  const appiumLogOk = !appiumLog || appiumLogReport.exists;
  const derivedDataOk = !derivedData || (existsSync(derivedData) && statSync(derivedData).isDirectory());
  const wdaStatusHttpOk = wdaStatus ? wdaStatus.httpOk : null;
  const wdaReady = wdaStatus ? wdaStatus.ready : null;
  const wdaStatusOk = wdaStatus ? wdaStatus.ok : null;
  const hasEvidence =
    appiumLogReport.exists ||
    derivedDataReport.logFiles.length > 0 ||
    derivedDataReport.xcresultBundles.length > 0 ||
    wdaStatus !== null;

  const inputsOk = hasEvidence && appiumLogOk && derivedDataOk;
  return {
    ...wdaGuidance({ inputsOk, wdaStatusOk, wdaStatusHttpOk, failureSignals: combinedSignals }),
    appiumLog: appiumLogReport,
    derivedData: derivedDataReport,
    ...(wdaStatus ? { checks: { wdaStatus } } : {}),
    summary: {
      requiredOk: inputsOk && wdaStatusOk !== false,
      appiumLogInspected: appiumLogReport.exists,
      wdaLogFilesFound: derivedDataReport.logFiles.length,
      xcresultBundlesFound: derivedDataReport.xcresultBundles.length,
      discoveredWdaUrls: serverUrls,
      failureSignals: combinedSignals,
      wdaStatusHttpOk,
      wdaReady,
      wdaStatusOk,
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const outputOptions = reportingOptions(process.argv.slice(2), "summary");
    const parsedArgs = parseWdaDiagnosticArgs(outputOptions.args);
    const report = await collectWdaDiagnostics(parsedArgs);
    // Keep excerpts and artifact paths in the private report, off compact stdout.
    const { summary, nextActions, recheck, checks } = report;
    const compact = { summary, nextActions, recheck };
    if (checks) {
      const { ok, status, httpOk, ready } = checks.wdaStatus;
      compact.checks = { wdaStatus: { ok, status, httpOk, ready } };
    }
    writeReport(report, outputOptions, compact);
    process.exitCode = report.summary.requiredOk ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${sanitizeDiagnosticText(error.message)}\n`);
    process.exitCode = 1;
  }
}
