import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, statSync, chmodSync, utimesSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { run, doctorRequiredOk, driverDoctorStatus, driverInstalled, parseDriverVersion } from "../appium/setup/scripts/env-check-helpers.mjs";
import { summarizeReport, reportingOptions, writeReport } from "../appium/setup/scripts/reporting.mjs";
import { smokeServer, parseOptions, serverCommand } from "../appium/setup/scripts/smoke-appium-server.mjs";
import { withSetupGuidance } from "../appium/setup/scripts/setup-guidance.mjs";
import { validateRepository } from "../validate-repository.mjs";
import { commandInvocation, windowsArgument } from "../appium/setup/scripts/windows-command.mjs";
import { windowsJobScript } from "../appium/setup/scripts/windows-job.mjs";
import {
  collectWdaDiagnostics,
  parseAppiumWdaLog,
  parseWdaDiagnosticArgs,
  sanitizeDiagnosticText,
  wdaGuidance,
} from "../appium/troubleshooting/scripts/collect-wda-diagnostics.mjs";

const fixture = fileURLToPath(new URL("fixtures/fake-appium.mjs", import.meta.url));
const windows = process.platform === "win32";
const options = (driver = "uiautomator2") => parseOptions(["--driver", driver, "--port", "0", "--startup-timeout-ms", windows ? "10000" : "600", "--cleanup-timeout-ms", windows ? "5000" : "250"]);
const command = (behavior = "normal") => ({ executable: process.execPath, prefixArgs: [fixture, behavior] });
const temporary = (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "appium helper (test)-"));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }));
  return dir;
};

const powershell = process.env.APPIUM_TEST_POWERSHELL || (windows ? "powershell.exe" : "");
test("PowerShell supervisor reads environment paths and runs its configured entrypoint", { skip: !powershell }, (t) => {
  const dir = temporary(t);
  const source = path.join(dir, "fixture source.cs");
  const config = path.join(dir, "command.json");
  const resultFile = path.join(dir, "result.json");
  // Exercise the real PowerShell bootstrap without invoking Windows APIs.
  writeFileSync(source, `public static class AppiumWindowsJob {
    public static bool OwnerExited { get { return false; } }
    public static bool Run(string executable, string commandLine, int parentId, string stopFile, int timeoutMs) {
      return executable == "fixture.exe" && commandLine == "space argument" && parentId == 123 && timeoutMs == 5000;
    }
  }`);
  writeFileSync(config, JSON.stringify({ executable: "fixture.exe", commandLine: "space argument",
    parentId: 123, stopFile: path.join(dir, "stop"), timeoutMs: 5000, resultFile }));
  const result = spawnSync(powershell, ["-NoProfile", "-NonInteractive", "-Command", windowsJobScript], {
    encoding: "utf8", timeout: 30000,
    env: { ...process.env, APPIUM_JOB_SOURCE: source, APPIUM_JOB_CONFIG: config },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(resultFile, "utf8")), { cleanupOk: true });
  // Also execute the environment-path read used when the owner has exited.
  writeFileSync(source, readFileSync(source, "utf8").replace("return false;", "return true;"));
  const orphan = spawnSync(powershell, ["-NoProfile", "-NonInteractive", "-Command", windowsJobScript], {
    encoding: "utf8", timeout: 30000,
    env: { ...process.env, APPIUM_JOB_SOURCE: source, APPIUM_JOB_CONFIG: config },
  });
  assert.equal(orphan.status, 0, orphan.stderr);
  assert.throws(() => statSync(dir), { code: "ENOENT" });
});

function launcher(dir, name, source, extension = ".cmd") {
  const entry = path.join(dir, `${name}.mjs`);
  writeFileSync(entry, source);
  const shim = path.join(dir, `${name}${windows ? extension : ""}`);
  writeFileSync(shim, windows
    ? `@echo off\r\n"${process.execPath}" "${entry}" %*\r\n`
    : `#!/usr/bin/env node\nimport ${JSON.stringify(pathToFileURL(entry).href)};\n`);
  chmodSync(shim, 0o755);
  return shim;
}

test("native Windows argument quoting preserves spaces and trailing backslashes", () => {
  assert.equal(windowsArgument('C:\\Program Files\\folder\\'), '"C:\\Program Files\\folder\\\\"');
  assert.equal(windowsArgument('a"b'), '"a\\"b"');
});

test("Windows batch execution resolves PATH and preserves literal path arguments", { skip: !windows }, (t) => {
  const dir = temporary(t);
  const shim = launcher(dir, "sdkmanager", 'console.log(JSON.stringify(process.argv.slice(2)));', ".bat");
  const args = ["--list_installed", "C:\\Program Files (x86)\\SDK & Tools\\", ""];
  const result = run(shim, args);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.deepEqual(JSON.parse(result.stdout), args);
  assert.throws(() => commandInvocation(shim, ["%PATH%"]), /Unsupported/);
  const npm = run("npm", ["--version"]);
  assert.equal(npm.ok, true, JSON.stringify(npm));
});

test("checks parse evidence beyond the old truncation boundary", () => {
  const doctor = run(process.execPath, ["-e", 'console.log("x".repeat(30000)); console.log("0 required fixes needed")']);
  assert.equal(doctor.ok, true);
  assert.equal(doctorRequiredOk(doctor.stdout), true);
  const listing = JSON.stringify({ padding: "x".repeat(30000), uiautomator2: { version: "9.0.0" } });
  const result = run(process.execPath, ["-e", `process.stdout.write(${JSON.stringify(listing)})`]);
  assert.equal(parseDriverVersion(result.stdout, "uiautomator2"), "9.0.0");
});

test("doctor status and evidence require an exact zero count", () => {
  for (const count of [0, 1, 10, 20]) {
    const line = count + " required fixes needed";
    const doctor = { ok: true, stderr: "\u001b[32m" + line + "\u001b[0m" };
    assert.equal(driverDoctorStatus(doctor).requiredOk, count === 0);
    const [evidence] = summarizeReport({ doctor }).doctorEvidence;
    assert.equal(evidence.requiredPassLine, count === 0 ? line : "");
  }
});

test("a driver without exported doctor checks has no doctor gate to run", () => {
  const doctor = { ok: true, stdout: 'The driver "chromium" does not export any doctor checks' };
  assert.deepEqual(driverDoctorStatus(doctor), { supported: false, requiredOk: false });
});

test("capture overflow is explicit and cannot pass", () => {
  const result = run(process.execPath, ["-e", 'process.stdout.write("x".repeat(100000))'], { maxBuffer: 1024 });
  assert.equal(result.ok, false);
  assert.equal(result.outputLimitExceeded, true);
  assert.deepEqual(driverDoctorStatus({ ok: false, error: "capture overflow", stdout: "not supported\n0 required fixes needed" }),
    { supported: true, requiredOk: false });
});

function checkGuidance(driver, report, id, recheck) {
  const { nextActions, recheck: checks, summary } = withSetupGuidance(driver, report);
  assert.deepEqual(summary, report.summary);
  assert.deepEqual(checks, recheck);
  assert.deepEqual(nextActions.map((action) => action.id), [id]);
  const [{ context, reason }] = nextActions;
  assert.ok(reason);
  assert.ok(statSync(new URL(`../../${context}`, import.meta.url)).isFile(), context);
  return context;
}

test("setup guidance distinguishes failed inspection, missing drivers and doctor failures", () => {
  for (const driver of ["chromium", "espresso", "flutter", "gecko", "mac2", "safari", "uiautomator2", "wincore", "xcuitest"]) {
    const version = { ok: false };
    const list = { ok: false };
    const report = {
      summary: { requiredOk: false, driverInstalled: false, doctorRequiredOk: false },
      appium: driver === "uiautomator2"
        ? { version, drivers: list, major: 4 }
        : { checks: { appiumVersion: version, driverList: list }, appiumMajor: 4 },
    };
    report.appium.appiumMode = "local";
    assert.match(checkGuidance(driver, report, "check-appium", ["appium", "driver-list", "doctor"]), /local-npx/);
    version.ok = true;
    checkGuidance(driver, report, "check-driver-list", ["driver-list", "doctor"]);
    list.ok = true;
    if (driver === "uiautomator2") {
      report.summary.appiumHomeAccessBlocked = true;
      checkGuidance(driver, report, "check-appium-home", ["driver-list", "doctor"]);
      report.summary.appiumHomeAccessBlocked = false;
    }
    checkGuidance(driver, report, "check-driver", ["driver-list", "doctor"]);
    report.summary.driverInstalled = true;
    report.summary.driverVersion = "1.0.0";
    checkGuidance(driver, report, "check-doctor", ["doctor"]);
  }
});

test("Android guidance resolves upstream failures before driver repair", () => {
  const summary = { requiredOk: false, javaOk: true, javacOk: false };
  const report = { summary: { requiredOk: false }, android: { ok: true, summary } };
  const check = (id, ...checks) => checkGuidance("uiautomator2", report, id, checks);
  assert.match(check("check-java", "android", "doctor"), /java-configuration/);
  checkGuidance("espresso", { android: {}, summary }, "check-java", ["android", "doctor"]);
  summary.javacOk = true;
  summary.androidHomeExists = false;
  check("check-sdk-path", "android", "doctor");
  summary.androidHomeExists = true;
  summary.baseToolingOk = false;
  check("check-android-tools", "android", "doctor");
  summary.baseToolingOk = true;
  summary.deviceInventoryOk = false;
  summary.targetReady = false;
  check("check-inventory", "android");
  summary.deviceInventoryOk = true;
  check("check-target", "android");
  report.android.ok = false;
  check("check-android-report", "android");
});

test("platform blockers take precedence over driver installation", () => {
  for (const driver of ["mac2", "xcuitest"]) {
    const report = { summary: { requiredOk: false, macHost: false }, xcode: { checks: { license: { ok: false } } } };
    checkGuidance(driver, report, "require-macos", ["host"]);
    report.summary.macHost = true;
    checkGuidance(driver, report, "check-xcode", ["xcode", "doctor"]);
  }
  for (const [driver, field] of [["gecko", "firefoxAvailable"], ["chromium", "supportedBrowserFound"], ["safari", "safaridriverOk"]]) {
    const summary = { requiredOk: false, [field]: false, doctorSupported: false };
    checkGuidance(driver, { summary }, "check-browser", ["browser", "doctor"]);
    const passed = withSetupGuidance(driver, { summary: { ...summary, [field]: true, requiredOk: true } });
    assert.deepEqual(passed.nextActions, []);
    assert.deepEqual(passed.recheck, []);
  }
});

function environmentFixture(t, driver) {
  const dir = temporary(t);
  const shim = `#!/usr/bin/env node
const name = process.argv[1].split(/[\\\\/]/).pop().replace(/\\.mjs$/, "");
if (name === "appium") {
  if (process.argv[2] === "-v") console.log(process.env.TEST_APPIUM_VERSION ?? "3.5.2");
  else if (process.argv[3] === "list") {
    console.log(process.env.TEST_LIST ?? JSON.stringify({[process.env.TEST_DRIVER]: {version: "12.8.2"}}));
    if (process.env.TEST_LIST_WARNING) console.error(process.env.TEST_LIST_WARNING);
  } else if (process.argv[3] === "doctor") {
    if (process.env.TEST_SKIP && (process.env[process.env.TEST_SKIP] !== "1" ||
        Boolean(process.env.SKIP_ANDROID) === Boolean(process.env.SKIP_IOS))) process.exit(2);
    process[process.env.TEST_DOCTOR_STREAM].write(process.env.TEST_DOCTOR_OUTPUT);
    process.exitCode = Number(process.env.TEST_DOCTOR_EXIT);
  } else process.exitCode = 1;
} else if (name === "xcodebuild") console.log("Xcode 26.6");
else if (name === "xcode-select") console.log("/fixture/Xcode.app/Contents/Developer");
else if (name === "xcrun") console.log("== Devices ==");
else if (name === "javac" && process.env.TEST_NO_JAVAC) process.exitCode = 1;
else if (name === "java" || name === "javac") console.log("21.0.1");
else if (name === "adb") console.log("List of devices attached");
else if (name === "emulator") console.log("fixture-avd");
else if (name === "sdkmanager") console.log(process.env.TEST_SDK_LIST ?? "platform-tools | installed\\nemulator | installed\\nplatforms;android-35 | installed\\nbuild-tools;35.0.0 | installed");
else console.log("fixture version 1.0");
`;
  for (const name of ["appium", "xcodebuild", "xcode-select", "xcrun", "java", "javac", "adb", "emulator", "sdkmanager", "firefox", "geckodriver", "safaridriver", "google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "msedge"]) {
    launcher(dir, name, shim, name === "sdkmanager" ? ".bat" : ".cmd");
  }
  const cli = fileURLToPath(new URL(`../appium/setup/scripts/check-${driver}-env.mjs`, import.meta.url));
  return (env, args = []) => {
    const result = spawnSync(process.execPath, [cli, "--format", "summary", ...args], {
      cwd: dir, encoding: "utf8", timeout: 30000,
      env: { ...process.env, PATH: `${dir}${path.delimiter}${process.env.PATH}`,
        ANDROID_HOME: dir, ANDROID_SDK_ROOT: dir, TEST_DRIVER: driver,
        TEST_DOCTOR_STREAM: "stdout", TEST_DOCTOR_OUTPUT: "0 required fixes needed",
        TEST_DOCTOR_EXIT: "0", ...env },
    });
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
}

test("Flutter scopes doctor to the requested mobile platform and checks the server version", (t) => {
  assert.equal(parseOptions(["--driver", "flutter"]).driver, "flutter");
  const inspect = environmentFixture(t, "flutter");
  const env = { TEST_LIST: '{"flutter":{"version":"4.7.0"}}', SKIP_ANDROID: "1", SKIP_IOS: "1" };
  const android = ["--target", "android"];
  assert.equal(inspect({ ...env, TEST_SKIP: "SKIP_IOS" }, android).summary.requiredOk, true);
  assert.equal(inspect({ ...env, TEST_DOCTOR_EXIT: "1" }, android).nextActions[0].id, "check-doctor");
  assert.equal(inspect({ ...env, TEST_APPIUM_VERSION: "4.0.0" }, android).nextActions[0].id, "check-driver-version");
  const ios = inspect({ ...env, TEST_SKIP: "SKIP_ANDROID" }, ["--target", "ios"]);
  assert.equal(ios.summary.requiredOk, process.platform === "darwin");
  if (process.platform !== "darwin") assert.equal(ios.nextActions[0].id, "check-flutter-host");
});

test("Flutter desktop and web check target prerequisites without mobile doctor", (t) => {
  const inspect = environmentFixture(t, "flutter");
  const env = { TEST_LIST: '{"flutter":{"version":"6.1.4"}}', TEST_APPIUM_VERSION: "4.0.0",
    CHROMEDRIVER_EXECUTABLE: process.execPath, MSEDGEDRIVER_EXECUTABLE: process.execPath };
  for (const [target, supported] of [["windows", windows], ["macos", process.platform === "darwin"],
    ["chrome", true], ["edge", windows]]) {
    const report = inspect(env, ["--target", target]);
    assert.equal(report.summary.requiredOk, supported, target);
    assert.deepEqual(report.doctorEvidence, []);
    if (!supported) assert.equal(report.nextActions[0].id, "check-flutter-host");
  }
  const chrome = ["--target", "chrome"];
  assert.equal(inspect({ ...env, CHROMEDRIVER_EXECUTABLE: "relative" }, chrome).nextActions[0].id, "check-webdriver");
  assert.equal(inspect({ ...env, TEST_APPIUM_VERSION: "3.5.2", TEST_LIST: '{"flutter":"4.2.2"}' },
    chrome).nextActions[0].id, "check-driver-version");
});

test("WinCore gates Windows, server compatibility and optional doctor support", (t) => {
  assert.equal(parseOptions(["--driver", "wincore"]).driver, "wincore");
  const inspect = environmentFixture(t, "wincore");
  const compatible = { TEST_LIST: '{"wincore":{"version":"3.3.2"}}' };
  const report = inspect({ ...compatible, TEST_DOCTOR_OUTPUT: "does not export any doctor checks", TEST_DOCTOR_EXIT: "1" });
  assert.equal(report.summary.doctorSupported, false);
  assert.equal(report.summary.requiredOk, windows);
  if (!windows) assert.equal(report.nextActions[0].id, "require-windows");
  const mismatch = inspect({});
  assert.equal(mismatch.summary.winCoreCompatible, false);
  assert.equal(mismatch.summary.requiredOk, false);
  if (windows) assert.equal(mismatch.nextActions[0].id, "check-driver-version");
  assert.equal(inspect({ ...compatible, TEST_DOCTOR_OUTPUT: "1 required fixes needed" }).summary.requiredOk, false);
});

test("Android inventory recognizes CLI versions and ignores available packages", (t) => {
  const inspect = environmentFixture(t, "android");
  const rows = [
    "Installed packages:",
    "  cmdline-tools/latest  unknown -> 24.0.0  Android SDK Command-line Tools",
    "  emulator  36.6.11 -> 37.3.10  Android Emulator",
    "  platform-tools  37.0.0  Android SDK Platform-Tools",
    "  platforms/android-37.0  2.0.0  Android SDK Platform",
    "  build-tools/36.0.0  36.0.0  Android SDK Build-Tools",
    "  system-images/android-36/google_apis/arm64-v8a  7.0.0  Google APIs",
  ];
  const ready = inspect({ TEST_SDK_LIST: rows.join("\n") });
  assert.equal(ready.summary.requiredOk, true);
  assert.ok(Object.values(ready.installed).every(Boolean));
  rows.splice(5, 0, "Available packages:");
  const missing = inspect({ TEST_SDK_LIST: rows.join("\n") });
  assert.equal(missing.installed.buildTools, false);
  assert.equal(missing.installed.systemImage, false);
  assert.equal(missing.summary.requiredOk, false);
  assert.equal(inspect({}).summary.requiredOk, true);
});

test("UiAutomator2 CLI distinguishes Java, missing driver and missing version evidence", (t) => {
  const inspect = environmentFixture(t, "uiautomator2");
  const java = inspect({ TEST_NO_JAVAC: "1", TEST_LIST: "{}" });
  assert.equal(java.android.summary.javacOk, false);
  assert.equal(java.nextActions[0].id, "check-java");
  const missing = inspect({ TEST_LIST: "{}" });
  assert.equal(missing.nextActions[0].id, "check-driver");
  const unknown = inspect({ TEST_LIST: '{"uiautomator2":{}}' });
  assert.equal(unknown.summary.driverInstalled, true);
  assert.equal(unknown.status, "blocked");
  assert.equal(unknown.nextActions[0].id, "check-driver-version");
  const ready = inspect({ TEST_LIST_WARNING: "warning on stderr" });
  assert.equal(ready.status, "passed");
  assert.equal(ready.summary.driverVersion, "12.8.2");
  assert.deepEqual(ready.nextActions, []);
});

for (const driver of ["xcuitest", "espresso", "mac2", "uiautomator2", "chromium", "gecko", "safari"]) {
test(`${driver} summary accepts doctor evidence from either stream only on success`, { skip: windows && ["xcuitest", "mac2", "safari"].includes(driver) }, (t) => {
  const inspect = environmentFixture(t, driver);
  for (const stream of ["stdout", "stderr"]) {
    for (const [exitCode, output, expected] of [
      [0, "0 required fixes needed, 2 optional fixes possible.\n", true],
      [1, "0 required fixes needed\n", false],
      [0, "1 required fixes needed\n", false],
    ]) {
      const report = inspect({ TEST_DOCTOR_STREAM: stream, TEST_DOCTOR_OUTPUT: output, TEST_DOCTOR_EXIT: String(exitCode) });
      assert.equal(report.summary.doctorRequiredOk, expected, `${stream}, exit ${exitCode}, ${output}`);
      if (driver !== "uiautomator2") assert.equal(report.appium.strictDoctorGateOk, expected);
      const hostSupported = !["xcuitest", "mac2", "safari"].includes(driver) || process.platform === "darwin";
      assert.equal(report.summary.requiredOk, expected && hostSupported);
      const expectedActions = !hostSupported ? ["require-macos"] : expected ? [] : ["check-doctor"];
      assert.deepEqual(report.nextActions.map((action) => action.id), expectedActions);
      if (expected && hostSupported) assert.deepEqual(report.recheck, []);
    }
  }
});
}

test("summary preserves gates and doctor evidence while reducing output", () => {
  const report = { checks: {
    doctor: { ok: true, stdout: `${"noise\n".repeat(8000)}0 required fixes needed`, stderr: "" },
    optional: { ok: false, command: "optional probe", stderr: "not installed" },
  }, summary: { requiredOk: true, optionalWarningsPresent: true } };
  const compact = summarizeReport(report);
  assert.deepEqual(compact.summary, report.summary);
  assert.equal(compact.status, "passed");
  assert.equal(compact.doctorEvidence[0].requiredPassLine, "0 required fixes needed");
  assert.equal(compact.unsuccessfulChecks.length, 1);
  assert.ok(JSON.stringify(compact).length < JSON.stringify(report).length / 20);
  assert.equal(summarizeReport({ summary: { requiredOk: false } }).status, "blocked");
});

test("report flags retain other arguments and diagnostic files never overwrite", (t) => {
  const dir = temporary(t);
  const reportPath = path.join(dir, "report.json");
  const parsed = reportingOptions(["--driver", "gecko", "--format=summary", "--report", reportPath]);
  assert.deepEqual(parsed.args, ["--driver", "gecko"]);
  assert.throws(() => reportingOptions(["--format", "invalid"]));
  // Run a separate process so stdout remains valid TAP in this test runner.
  const module = new URL("../appium/setup/scripts/reporting.mjs", import.meta.url).href;
  const code = `import {writeReport} from ${JSON.stringify(module)}; writeReport({summary:{requiredOk:true}}, ${JSON.stringify(parsed)});`;
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).diagnosticsPath, reportPath);
  assert.equal(JSON.parse(readFileSync(reportPath)).summary.requiredOk, true);
  if (process.platform !== "win32") assert.equal(statSync(reportPath).mode & 0o777, 0o600);
  assert.throws(() => writeReport({}, parsed), /EEXIST/);
  const autoCode = `import {writeReport} from ${JSON.stringify(module)}; writeReport({summary:{requiredOk:true}}, {format:"summary",reportPath:"auto"});`;
  const auto = spawnSync(process.execPath, ["--input-type=module", "-e", autoCode], { encoding: "utf8" });
  assert.equal(auto.status, 0, auto.stderr);
  const autoPath = JSON.parse(auto.stdout).diagnosticsPath;
  t.after(() => rmSync(path.dirname(autoPath), { recursive: true, force: true }));
  assert.equal(JSON.parse(readFileSync(autoPath)).summary.requiredOk, true);
});

test("server smoke preserves an existing listener and cleans up its own process", async (t) => {
  const existing = http.createServer((req, res) => res.end("unrelated"));
  await new Promise((resolve) => existing.listen(0, "127.0.0.1", resolve));
  t.after(() => existing.close());
  const port = existing.address().port;
  const report = await smokeServer({ ...options(), port }, { command: command() });
  assert.equal(report.summary.requiredOk, true, JSON.stringify(report.summary));
  assert.notEqual(new URL(report.serverUrl).port, String(port));
  assert.equal(await (await fetch(`http://127.0.0.1:${port}`)).text(), "unrelated");
  await assert.rejects(fetch(report.serverUrl));
});

for (const behavior of ["exit", "not-ready", "wrong-driver", "invalid-json"]) {
  test(`server ${behavior} blocks and still cleans up`, async () => {
    const report = await smokeServer(options(), { command: command(behavior) });
    assert.equal(report.summary.requiredOk, false);
    assert.equal(report.checks.cleanupOk, true);
    assert.match(report.summary.error, behavior === "exit" ? /exited/ : /timed out/);
  });
}

test("missing command blocks without unhandled spawn errors", async () => {
  const report = await smokeServer(options(), { command: { executable: "/missing/appium", prefixArgs: [] } });
  assert.equal(report.summary.requiredOk, false);
  assert.equal(report.checks.cleanupOk, !windows); // Windows startup errors lack a verified job result.
});

test("owned child processes exit and stubborn servers are terminated", async () => {
  for (const behavior of ["child", "ignore-term"]) {
    const report = await smokeServer(options(), { command: command(behavior) });
    assert.equal(report.summary.requiredOk, true, JSON.stringify(report.summary));
    const worker = report.logs.match(/worker-pid=(\d+)/)?.[1];
    if (worker) assert.throws(() => process.kill(Number(worker), 0), /ESRCH/);
  }
});

test("cleanup removes descendants after the server parent exits", async () => {
  const report = await smokeServer(options(), { command: command("orphan") });
  assert.equal(report.summary.requiredOk, false);
  assert.equal(report.checks.cleanupOk, true, JSON.stringify(report));
  const worker = report.logs.match(/worker-pid=(\d+)/)?.[1];
  assert.ok(worker, report.logs);
  assert.throws(() => process.kill(Number(worker), 0), /ESRCH/);
});

test("Windows job survives Node supervisor death long enough to clean its tree", { skip: !windows, timeout: 30000 }, async (t) => {
  const dir = temporary(t);
  const entry = path.join(dir, "owner.mjs");
  const jobModule = new URL("../appium/setup/scripts/windows-job.mjs", import.meta.url).href;
  writeFileSync(entry, `import {spawnWindowsJob} from ${JSON.stringify(jobModule)};
const child = spawnWindowsJob(process.execPath, ${JSON.stringify([fixture, "child", "--port", "0"])}, 5000);
child.stdout.pipe(process.stdout); child.stderr.pipe(process.stderr);
`);
  const owner = spawn(process.execPath, [entry]);
  t.after(() => { if (owner.exitCode === null && owner.signalCode === null) owner.kill(); });
  let output = "";
  let worker;
  owner.stdout.on("data", (chunk) => {
    output += chunk;
    worker = output.match(/worker-pid=(\d+)/)?.[1];
    if (worker && owner.signalCode === null) owner.kill();
  });
  owner.stderr.on("data", (chunk) => { output += chunk; });
  await new Promise((resolve, reject) => { owner.once("close", resolve); owner.once("error", reject); });
  assert.ok(worker, output);
  const deadline = Date.now() + 6000;
  while (Date.now() < deadline) {
    try { process.kill(Number(worker), 0); }
    catch (error) { if (error.code === "ESRCH") break; throw error; }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.throws(() => process.kill(Number(worker), 0), /ESRCH/);
});

test("Chromium creates/deletes a session and keeps downloads disabled", async () => {
  const report = await smokeServer({ ...options("chromium"), browser: "edge",
    browserBinary: "C:\\Program Files (x86)\\Microsoft\\Edge\\msedge.exe",
    driverExecutable: "C:\\Web Drivers\\msedgedriver.exe" }, { command: command() });
  assert.equal(report.summary.requiredOk, true, JSON.stringify(report.summary));
  assert.match(report.logs, /autodownload=false/);
  assert.match(report.logs, /session-deleted/);
  const caps = JSON.parse(report.logs.match(/capabilities=(.*)/)[1]);
  assert.equal(caps.platformName, { darwin: "mac", linux: "linux", win32: "windows" }[process.platform]);
  assert.equal(caps.browserName, "MicrosoftEdge");
  assert.equal(caps["ms:edgeOptions"].binary, "C:\\Program Files (x86)\\Microsoft\\Edge\\msedge.exe");
  assert.equal(caps["appium:executable"], "C:\\Web Drivers\\msedgedriver.exe");
  for (const behavior of ["session-failure", "delete-failure"]) {
    const failed = await smokeServer(options("chromium"), { command: command(behavior) });
    assert.equal(failed.summary.requiredOk, false);
    assert.equal(failed.checks.cleanupOk, true);
  }
});

test("SIGTERM interrupts startup and cleans up", { skip: process.platform === "win32" }, async () => {
  const child = spawn(process.execPath, [fileURLToPath(new URL("fixtures/smoke-wrapper.mjs", import.meta.url))]);
  let stdout = "";
  child.stdout.on("data", (data) => { stdout += data; });
  const timer = setTimeout(() => child.kill("SIGTERM"), 250);
  const code = await new Promise((resolve) => child.once("exit", resolve));
  clearTimeout(timer);
  assert.equal(code, 1);
  const report = JSON.parse(stdout);
  assert.equal(report.summary.error, "Interrupted");
  assert.equal(report.checks.cleanupOk, true);
});

test("local mode resolves a real dependency and never falls back globally", (t) => {
  const dir = temporary(t);
  assert.throws(() => serverCommand("local", dir), /no download or global fallback/);
  const appium = path.join(dir, "node_modules/appium");
  mkdirSync(appium, { recursive: true });
  writeFileSync(path.join(appium, "package.json"), '{"bin":{"appium":"main.js"}}');
  writeFileSync(path.join(appium, "main.js"), "");
  assert.deepEqual(serverCommand("local", dir).prefixArgs, [path.join(appium, "main.js")]);
  assert.throws(() => parseOptions(["--driver", "gecko", "--allow-driver-download"]));
});

test("smoke CLI uses global mode by default and supports an explicit local dependency", async (t) => {
  const dir = temporary(t);
  const fixtureUrl = JSON.stringify(new URL("fixtures/fake-appium.mjs", import.meta.url).href);
  const fakeImport = `import ${fixtureUrl};\n`;
  launcher(dir, "appium", fakeImport);
  const packageDir = path.join(dir, "node_modules/appium");
  mkdirSync(packageDir, { recursive: true });
  writeFileSync(path.join(packageDir, "package.json"), '{"bin":{"appium":"main.mjs"}}');
  writeFileSync(path.join(packageDir, "main.mjs"), fakeImport);
  const cli = fileURLToPath(new URL("../appium/setup/scripts/smoke-appium-server.mjs", import.meta.url));
  for (const [mode, driver] of [["global", "uiautomator2"], ["local", "uiautomator2"], ["global", "espresso"], ["global", "gecko"], ["global", "chromium"]]) {
    const args = [cli, "--driver", driver, "--port", "0"];
    if (mode === "local") args.push("--appium-mode", "local");
    const child = spawn(process.execPath, args, { cwd: dir, env: { ...process.env, PATH: `${dir}${path.delimiter}${process.env.PATH}` } });
    let output = "";
    child.stdout.on("data", (chunk) => { output += chunk; });
    const code = await new Promise((resolve) => child.once("close", resolve));
    assert.equal(code, 0, output);
    const report = JSON.parse(output);
    assert.equal(report.appiumMode, mode);
    assert.equal(report.summary.requiredOk, true);
  }
});


function utilitySkill(name) {
  const file = new URL(`../../skills/utilities/${name}/SKILL.md`, import.meta.url);
  const skill = readFileSync(file, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  assert.ok(skill, `Missing frontmatter for ${name}`);
  return { frontmatter: skill[1], body: skill[2] };
}

test("Android CLI is directly discoverable without a driver setup handoff", () => {
  const { frontmatter } = utilitySkill("android-cli");
  assert.match(frontmatter, /^  renma\.published-entrypoint: (["'])true\1$/m);
});

test("app inspection declares and loads the shared capabilities guide on demand", () => {
  const { frontmatter, body } = utilitySkill("appium-app-inspection");
  const guide = "contexts/tools/appium/capabilities.md";
  const optional = frontmatter.match(/^  renma\.optional-context: .+$/m);
  const required = frontmatter.match(/^  renma\.requires-context: .+$/m);
  assert.ok(optional?.[0].includes(guide), "Missing optional capabilities guide");
  assert.ok(!required?.[0].includes(guide), "Package inspection alone should not require capabilities");
  assert.ok(body.includes(guide), "The workflow should point to the capabilities guide");
  assert.doesNotMatch(body, /@capabilities\b/);
});

test("repository validator detects broken links, metadata, syntax, and whitespace", (t) => {
  const dir = temporary(t);
  const git = (...args) => {
    const result = spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
  };
  mkdirSync(path.join(dir, "skills/setup/drivers/example/agents"), { recursive: true });
  mkdirSync(path.join(dir, "contexts"));
  mkdirSync(path.join(dir, "tools"));
  writeFileSync(path.join(dir, "AGENTS.md"), "# Guide\n");
  writeFileSync(path.join(dir, "skills/setup/SKILL.md"),
    '---\nname: setup\ndescription: Router\n---\nRead `skills/setup/drivers/example/SKILL.md`.\n');
  const skillPath = path.join(dir, "skills/setup/drivers/example/SKILL.md");
  writeFileSync(skillPath, '---\nname: example\ndescription: Example\n---\nRead `contexts/example.md`.\n');
  writeFileSync(path.join(dir, "contexts/example.md"), "Example\n");
  writeFileSync(path.join(dir, "tools/check.mjs"), "export const ok = true;\n");
  git("init", "--quiet"); git("add", ".");
  git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "--quiet", "-m", "fixture");
  const initial = validateRepository(dir, { all: true });
  assert.equal(initial.summary.requiredOk, true);
  assert.equal(initial.summary.skillsChecked, 2);
  const uiPath = path.join(dir, "skills/setup/drivers/example/agents/openai.yaml");
  writeFileSync(uiPath, 'interface:\n  display_name: Example\n  short_description: Example\n  default_prompt: Use $wrong\n');
  assert.ok(validateRepository(dir).errors.some((item) => /wrong skill/.test(item.message)));
  rmSync(uiPath);
  rmSync(path.join(dir, "contexts/example.md"));
  assert.ok(validateRepository(dir).errors.some((item) => item.check === "reference"));
  writeFileSync(skillPath, '---\nname: wrong-name\ndescription: Example\n---\nTrailing space  \n');
  writeFileSync(path.join(dir, "tools/check.mjs"), "export const = ;\n");
  const report = validateRepository(dir);
  for (const check of ["metadata", "syntax", "whitespace"]) assert.ok(report.errors.some((item) => item.check === check), check);
});

test("WDA CLI keeps excerpts in the private report and separates collection from diagnosis", (t) => {
  const dir = temporary(t);
  const log = path.join(dir, "appium.log");
  const output = path.join(dir, "diagnostics.json");
  writeFileSync(log, "[WebDriverAgent] xcodebuild failed with code 65 Authorization: Bearer private-value");
  const cli = fileURLToPath(new URL("../appium/troubleshooting/scripts/collect-wda-diagnostics.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [cli, "--appium-log", log, "--derived-data", dir,
    "--format", "summary", "--report", output], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const compact = JSON.parse(result.stdout);
  assert.equal(compact.status, "passed");
  assert.equal(compact.nextActions[0].id, "check-wda-build");
  assert.deepEqual(compact.recheck, ["wda-build"]);
  assert.doesNotMatch(result.stdout, /matchedLines|latestLogExcerpt|private-value/);
  const full = JSON.parse(readFileSync(output, "utf8"));
  assert.deepEqual(full.nextActions, compact.nextActions);
  assert.match(full.appiumLog.matchedLines[0], /Bearer <redacted>/);
  assert.doesNotMatch(JSON.stringify(full), /private-value/);
  const bad = spawnSync(process.execPath, [cli, "--wda-url", "invalid", "--format", "summary"], { encoding: "utf8" });
  assert.equal(bad.status, 1, bad.stderr);
  const blocked = JSON.parse(bad.stdout);
  assert.equal(blocked.checks.wdaStatus.ok, false);
  assert.equal(blocked.nextActions[0].id, "check-wda-endpoint");
  assert.equal(blocked.status, "blocked");
});

test("WDA guidance prioritizes missing inputs and live failures over stale signals", () => {
  const failureSignals = { proxyFailure: true };
  const state = { inputsOk: false, wdaStatusOk: false, wdaStatusHttpOk: false, failureSignals };
  assert.equal(wdaGuidance(state).nextActions[0].id, "check-wda-inputs");
  state.inputsOk = true;
  assert.equal(wdaGuidance(state).nextActions[0].id, "check-wda-endpoint");
  state.wdaStatusHttpOk = true;
  assert.equal(wdaGuidance(state).nextActions[0].id, "check-wda-readiness");
  state.wdaStatusOk = true;
  assert.equal(wdaGuidance(state).nextActions[0].id, "check-wda-proxy");
  assert.deepEqual(wdaGuidance({ inputsOk: true, failureSignals: {} }), { nextActions: [], recheck: [] });
});

test("WDA diagnostics helper collects sanitized Appium and DerivedData logs and probes WDA status", async (t) => {
  const dir = temporary(t);
  const derivedRoot = path.join(dir, "DerivedData");
  const wdaDir = path.join(derivedRoot, "WebDriverAgent-abc123/Logs/Test");
  mkdirSync(path.join(wdaDir, "Run.xcresult"), { recursive: true });
  const runnerLog = path.join(wdaDir, "StandardOutputAndStandardError-WebDriverAgentRunner.txt");
  writeFileSync(
    runnerLog,
    [
      "2026-10-26 ServerURLHere->http://user:pass@127.0.0.1:8100<-ServerURLHere",
      'Signing for "WebDriverAgentRunner" requires a development team. DEVELOPMENT_TEAM=ABC1234567',
      "Apple Development: dev@example.com (ABC1234567) on 00008110-0011223344556677",
    ].join("\n"),
  );
  const appiumLog = path.join(dir, "appium.log");
  writeFileSync(
    appiumLog,
    [
      `[XCUITest] Using DerivedData at ${path.join(derivedRoot, "WebDriverAgent-abc123")}`,
      '[WebDriverAgent] Capabilities: {"appium:xcodeOrgId":"EXAMPLE123","appium:udid":"A1B2C3D4-E5F6-4789-ABCD-0123456789EF"}',
      "[WD Proxy] Proxying [GET /status] to [GET http://127.0.0.1:8100/status] with no body",
      "[WD Proxy] connect ECONNREFUSED 127.0.0.1:8100",
      "[Xcode] xcodebuild failed with code 65",
    ].join("\n"),
  );

  const wdaServer = http.createServer((req, res) => {
    if (req.url === "/status") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ value: { state: "success", os: { name: "iOS" } } }));
      return;
    }
    res.writeHead(404);
    res.end("not found");
  });
  await new Promise((resolve) => wdaServer.listen(0, "127.0.0.1", resolve));
  t.after(() => wdaServer.close());
  const wdaPort = wdaServer.address().port;

  const parsed = parseWdaDiagnosticArgs([
    "--appium-log", appiumLog,
    "--derived-data", derivedRoot,
    "--wda-url", `http://127.0.0.1:${wdaPort}`,
    "--max-lines", "10",
  ]);
  const report = await collectWdaDiagnostics(parsed);
  assert.equal(report.summary.requiredOk, true);
  assert.equal(report.nextActions[0].id, "check-wda-signing");
  assert.equal(report.summary.appiumLogInspected, true);
  assert.equal(report.summary.wdaLogFilesFound, 1);
  assert.equal(report.summary.xcresultBundlesFound, 1);
  assert.equal(report.summary.wdaStatusHttpOk, true);
  assert.equal(report.summary.wdaReady, true);
  assert.equal(report.summary.wdaStatusOk, true);
  assert.deepEqual(report.summary.failureSignals, {
    signingError: true,
    xcodebuildFailed: true,
    proxyFailure: true,
  });
  assert.ok(report.summary.discoveredWdaUrls.includes("http://127.0.0.1:8100"));
  const serialized = JSON.stringify(report);
  assert.doesNotMatch(
    serialized,
    /ABC1234567|EXAMPLE123|00008110-0011223344556677|A1B2C3D4-E5F6-4789-ABCD-0123456789EF|user:pass|dev@example\.com/,
  );
  assert.equal(
    sanitizeDiagnosticText("xcodeOrgId: ZYX9876543 udid 0123456789abcdef0123456789abcdef01234567"),
    "xcodeOrgId=<redacted-team-id> udid <redacted-udid>",
  );
});

test("WDA diagnostics helper selects newest log globally, preserves query in status URL, and distinguishes HTTP probe from readiness", async (t) => {
  const dir = temporary(t);
  const derivedRoot = path.join(dir, "DerivedData");
  const olderDir = path.join(derivedRoot, "WebDriverAgent-older");
  const newerDir = path.join(derivedRoot, "WebDriverAgent-newer");
  const olderDirLog = path.join(olderDir, "Logs/Test/StandardOutputAndStandardError-WebDriverAgentRunner.txt");
  const newerDirLog = path.join(newerDir, "Logs/Test/StandardOutputAndStandardError-WebDriverAgentRunner.txt");
  mkdirSync(path.dirname(olderDirLog), { recursive: true });
  mkdirSync(path.dirname(newerDirLog), { recursive: true });
  writeFileSync(olderDirLog, "2026-10-27 ServerURLHere->http://127.0.0.1:8101<-ServerURLHere\n");
  writeFileSync(newerDirLog, 'Signing for "WebDriverAgentRunner" requires a development team.\n');

  const olderTime = new Date("2026-01-01T00:00:00Z");
  const newerTime = new Date("2026-01-02T00:00:00Z");
  utimesSync(newerDirLog, olderTime, olderTime);
  utimesSync(olderDirLog, newerTime, newerTime);
  utimesSync(olderDir, olderTime, olderTime);
  utimesSync(newerDir, newerTime, newerTime);

  const requestedUrls = [];
  const wdaServer = http.createServer((req, res) => {
    requestedUrls.push(req.url);
    if (req.url === "/status?run=1&token=secret123") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ value: { ready: false } }));
      return;
    }
    if (req.url === "/err/status") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ value: { error: "unknown error", message: "WDA crashed" } }));
      return;
    }
    res.writeHead(404);
    res.end("not found");
  });
  await new Promise((resolve) => wdaServer.listen(0, "127.0.0.1", resolve));
  t.after(() => wdaServer.close());
  const wdaPort = wdaServer.address().port;

  const report = await collectWdaDiagnostics({
    derivedData: derivedRoot,
    wdaUrl: `http://127.0.0.1:${wdaPort}/?run=1&token=secret123`,
  });

  assert.equal(report.derivedData.logFiles[0], sanitizeDiagnosticText(olderDirLog));
  assert.equal(report.derivedData.failureSignals.signingError, false);
  assert.deepEqual(report.derivedData.serverUrlsFromWdaLog, ["http://127.0.0.1:8101"]);

  assert.deepEqual(requestedUrls, ["/status?run=1&token=secret123"]);
  assert.equal(report.checks.wdaStatus.url, `http://127.0.0.1:${wdaPort}/status?run=1&token=%3Credacted%3E`);
  assert.equal(report.checks.wdaStatus.command, `GET http://127.0.0.1:${wdaPort}/status?run=1&token=%3Credacted%3E`);
  assert.equal(report.checks.wdaStatus.httpOk, true);
  assert.equal(report.checks.wdaStatus.status, 200);
  assert.equal(report.checks.wdaStatus.ready, false);
  assert.equal(report.checks.wdaStatus.ok, false);
  assert.equal(report.checks.wdaStatus.stdout, '{"ready":false}');
  assert.equal(report.summary.wdaStatusHttpOk, true);
  assert.equal(report.summary.wdaReady, false);
  assert.equal(report.summary.wdaStatusOk, false);
  assert.equal(report.summary.requiredOk, false);
  assert.doesNotMatch(JSON.stringify(report), /secret123/);

  const summary = summarizeReport(report);
  assert.equal(summary.status, "blocked");
  assert.equal(summary.summary.wdaStatusHttpOk, true);
  assert.equal(summary.summary.wdaReady, false);
  assert.equal(summary.summary.wdaStatusOk, false);

  const invalidScheme = await collectWdaDiagnostics({ wdaUrl: "data:application/json,{\"value\":{\"ready\":true}}" });
  assert.equal(invalidScheme.checks.wdaStatus.ok, false);
  assert.equal(invalidScheme.checks.wdaStatus.httpOk, false);
  assert.match(invalidScheme.checks.wdaStatus.error, /http:\/\/ or https:\/\//);

  const errorPayload = await collectWdaDiagnostics({ wdaUrl: `http://127.0.0.1:${wdaPort}/err` });
  assert.deepEqual(errorPayload.derivedData.inspectedRoots, []);
  assert.equal(errorPayload.nextActions[0].id, "check-wda-readiness");
  assert.equal(errorPayload.checks.wdaStatus.httpOk, true);
  assert.equal(errorPayload.checks.wdaStatus.ready, null);
  assert.equal(errorPayload.checks.wdaStatus.ok, false);
  assert.equal(errorPayload.checks.wdaStatus.stdout, "");
  assert.match(errorPayload.checks.wdaStatus.stderr, /WDA crashed/);
});

test("WDA diagnostics helper sanitizes identifiers in artifact paths across full and summary reports", async (t) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "appium-wda-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }));
  const pathUuid = "11111111-2222-3333-4444-555555555555";
  const rootUuid = "66666666-7777-8888-9999-aaaaaaaaaaaa";
  const wdaRoot = path.join(dir, rootUuid, "DerivedData", "WebDriverAgent-sim");
  const uuidLogDir = path.join(wdaRoot, "Logs", "Test", pathUuid);
  mkdirSync(path.join(uuidLogDir, "Run.xcresult"), { recursive: true });
  writeFileSync(
    path.join(uuidLogDir, "Session-WebDriverAgentRunner-test.log"),
    "2026-10-27 ServerURLHere->http://127.0.0.1:8102<-ServerURLHere\n",
  );
  const appiumLog = path.join(dir, "appium.log");
  writeFileSync(appiumLog, `[XCUITest] Using DerivedData at ${wdaRoot.replace(/\\/g, "/")}\n`);

  const report = await collectWdaDiagnostics({ appiumLog, derivedData: path.join(dir, rootUuid, "DerivedData") });
  assert.equal(report.summary.wdaLogFilesFound, 1);
  assert.equal(report.summary.xcresultBundlesFound, 1);
  assert.deepEqual(report.derivedData.serverUrlsFromWdaLog, ["http://127.0.0.1:8102"]);
  assert.ok(report.derivedData.logFiles[0].includes("<redacted-udid>"));
  assert.ok(report.derivedData.xcresultBundles[0].includes("<redacted-udid>"));
  assert.doesNotMatch(JSON.stringify(report), new RegExp(`${pathUuid}|${rootUuid}`, "i"));
  assert.doesNotMatch(JSON.stringify(summarizeReport(report)), new RegExp(`${pathUuid}|${rootUuid}`, "i"));

  if (!windows) {
    assert.equal(report.appiumLog.derivedDataPaths.length, 1);
    assert.ok(report.appiumLog.derivedDataPaths[0].includes("<redacted-udid>"));
    const previousHome = process.env.HOME;
    process.env.HOME = dir;
    try {
      const discovered = await collectWdaDiagnostics({ appiumLog });
      assert.equal(discovered.summary.wdaLogFilesFound, 1);
      assert.deepEqual(discovered.derivedData.serverUrlsFromWdaLog, ["http://127.0.0.1:8102"]);
      assert.doesNotMatch(JSON.stringify(discovered), new RegExp(`${pathUuid}|${rootUuid}`, "i"));
      assert.doesNotMatch(JSON.stringify(summarizeReport(discovered)), new RegExp(`${pathUuid}|${rootUuid}`, "i"));
    } finally {
      if (previousHome === undefined) delete process.env.HOME;
      else process.env.HOME = previousHome;
    }
  }
});

test("WDA diagnostics helper discovers quoted DerivedData paths containing spaces", async (t) => {
  const parsedLog = parseAppiumWdaLog(
    [
      'Using DerivedData at "/Volumes/CI Builds/job/DerivedData/WebDriverAgent-test"',
      "Using DerivedData at '/Volumes/My Volume/job/DerivedData/WebDriverAgent-single'",
      "Using DerivedData at /DerivedData/WebDriverAgent-root",
      "Using DerivedData at /Volumes/CI/workspace/ios[release]/DerivedData/WebDriverAgent-bracket",
      "Using DerivedData at (/Volumes/CI/workspace/ios(1)/DerivedData/WebDriverAgent-paren)",
      "Command '/usr/bin/xcodebuild -project WDA.xcodeproj -derivedDataPath /Users/dev/DerivedData/WebDriverAgent-cmd' exited with code 65",
      'Command \'/usr/bin/xcodebuild -derivedDataPath "/Volumes/CI Builds/job/DerivedData/WebDriverAgent-nested/"\' exited',
    ].join("\n"),
  );
  assert.deepEqual(parsedLog.derivedDataPaths, [
    "/Volumes/CI Builds/job/DerivedData/WebDriverAgent-test",
    "/Volumes/My Volume/job/DerivedData/WebDriverAgent-single",
    "/DerivedData/WebDriverAgent-root",
    "/Volumes/CI/workspace/ios[release]/DerivedData/WebDriverAgent-bracket",
    "/Volumes/CI/workspace/ios(1)/DerivedData/WebDriverAgent-paren",
    "/Users/dev/DerivedData/WebDriverAgent-cmd",
    "/Volumes/CI Builds/job/DerivedData/WebDriverAgent-nested",
  ]);

  const dir = temporary(t);
  const spacedWdaRoot = path.join(dir, "CI Builds", "job", "DerivedData", "WebDriverAgent-space");
  const spacedLogDir = path.join(spacedWdaRoot, "Logs", "Test");
  mkdirSync(spacedLogDir, { recursive: true });
  const spacedLog = path.join(spacedLogDir, "Session-WebDriverAgentRunner-space.log");
  writeFileSync(spacedLog, "2026-12-07 ServerURLHere->http://127.0.0.1:8103<-ServerURLHere\n");
  const appiumLog = path.join(dir, "appium.log");
  writeFileSync(appiumLog, `[XCUITest] Using DerivedData at "${spacedWdaRoot}"\n`);

  const previousHome = process.env.HOME;
  const previousUserProfile = process.env.USERPROFILE;
  process.env.HOME = dir;
  process.env.USERPROFILE = dir;
  try {
    const discovered = await collectWdaDiagnostics({ appiumLog });
    assert.deepEqual(discovered.appiumLog.derivedDataPaths, [sanitizeDiagnosticText(spacedWdaRoot)]);
    assert.equal(discovered.summary.wdaLogFilesFound, 1);
    assert.equal(discovered.derivedData.logFiles[0], sanitizeDiagnosticText(spacedLog));
    assert.deepEqual(discovered.derivedData.serverUrlsFromWdaLog, ["http://127.0.0.1:8103"]);
  } finally {
    if (previousHome === undefined) delete process.env.HOME;
    else process.env.HOME = previousHome;
    if (previousUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = previousUserProfile;
  }
});

test("driverInstalled and parseDriverVersion handle JSON installed flags without regex bleed", () => {
  const notInstalledJson = JSON.stringify({
    chromium: { version: "1.2.3", installed: false },
    other: { description: "supports xcuitest and chromium" },
  });
  assert.equal(parseDriverVersion(notInstalledJson, "chromium"), "");
  assert.equal(driverInstalled(notInstalledJson, "chromium"), false);
  assert.equal(driverInstalled(notInstalledJson, "xcuitest"), false);

  const installedJson = JSON.stringify({
    uiautomator2: { version: "3.1.0", installed: true },
  });
  assert.equal(parseDriverVersion(installedJson, "uiautomator2"), "3.1.0");
  assert.equal(driverInstalled(installedJson, "uiautomator2"), true);
});
