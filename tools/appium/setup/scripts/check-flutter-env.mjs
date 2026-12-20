#!/usr/bin/env node
import path from "node:path";
import { parseArgs } from "node:util";
import { appiumDriverChecks, executable, hostReport, isMac, isWindows, isLinux } from "./env-check-helpers.mjs";
import { reportingOptions, writeReport } from "./reporting.mjs";
import { withSetupGuidance } from "./setup-guidance.mjs";

const output = reportingOptions();
const { values: { target } } = parseArgs({
  args: output.args, options: { target: { type: "string" }, "appium-mode": { type: "string" } },
});
const hosts = {
  android: isMac || isWindows || isLinux, ios: isMac,
  macos: isMac, windows: isWindows, chrome: isMac || isWindows || isLinux, edge: isWindows,
};
if (!Object.hasOwn(hosts, target)) throw new Error(`Specify --target ${Object.keys(hosts).join("|")}`);

const mobile = target === "android" || target === "ios";
const doctorEnv = { ...process.env };
delete doctorEnv.SKIP_ANDROID;
delete doctorEnv.SKIP_IOS;
doctorEnv[target === "android" ? "SKIP_IOS" : "SKIP_ANDROID"] = "1";
const appium = appiumDriverChecks("flutter", { skipDoctor: !mobile || !hosts[target], doctorEnv });

// Desktop and web sessions were introduced in different releases on the Appium 3 line.
const minimumMinor = { chrome: 3, edge: 5, macos: 6, windows: 6 }[target];
const [major, minor] = String(appium.version).split(".").map(Number);
const driverCompatible = appium.appiumMajor === 4 ? major >= 5 :
  appium.appiumMajor === 3 && (major === 3 && mobile || major === 4 && minor >= (minimumMinor ?? 0));
const variable = { chrome: "CHROMEDRIVER_EXECUTABLE", edge: "MSEDGEDRIVER_EXECUTABLE" }[target];
const binary = variable && process.env[variable];
const webDriverOk = variable ? Boolean(binary && path.isAbsolute(binary) && executable(binary)) : null;
const summary = {
  target, hostSupported: hosts[target], driverInstalled: appium.installed,
  driverVersion: appium.version, driverCompatible, webDriverOk,
  doctorSupported: mobile, doctorRequiredOk: mobile ? appium.strictDoctorGateOk : null,
  requiredOk: hosts[target] && appium.checks.appiumVersion.ok && appium.installed &&
    driverCompatible && webDriverOk !== false && (!mobile || appium.strictDoctorGateOk),
};
writeReport(withSetupGuidance("flutter", { host: hostReport(), appium, summary }), output);
