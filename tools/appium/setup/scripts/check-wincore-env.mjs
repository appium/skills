#!/usr/bin/env node
import { reportingOptions, writeReport } from "./reporting.mjs";
import { withSetupGuidance } from "./setup-guidance.mjs";
import { appiumDriverChecks, driverDoctorStatus, hostReport, isWindows } from "./env-check-helpers.mjs";

const outputOptions = reportingOptions();
const appium = appiumDriverChecks("wincore");
const doctor = driverDoctorStatus(appium.checks.doctor);
const major = Number(/^([0-9]+)\./.exec(appium.version)?.[1]);
const winCoreCompatible = appium.appiumMajor === 3
  ? major > 0 && major < 4
  : appium.appiumMajor === 4 && major >= 4;

writeReport(withSetupGuidance("wincore", {
  host: hostReport(),
  appium,
  summary: {
    requiredOk: isWindows && appium.checks.appiumVersion.ok && appium.installed &&
      winCoreCompatible && (!doctor.supported || doctor.requiredOk),
    windowsHost: isWindows,
    driverInstalled: appium.installed,
    driverVersion: appium.version,
    winCoreCompatible,
    doctorSupported: doctor.supported,
    doctorRequiredOk: doctor.requiredOk,
  },
}), outputOptions);
