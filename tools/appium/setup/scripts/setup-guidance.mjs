import { guidance } from "./reporting.mjs";

// Route the first unmet prerequisite. A dependent check (e.g. doctor without
// an installed driver) may recover once that prerequisite is fixed.
const setup = "contexts/tools/appium/setup";
const android = "contexts/platform/android";
const driverReferences = {
  chromium: "driver-validation",
  espresso: "driver-install",
  flutter: "decision-logic",
  gecko: "driver-validation",
  mac2: "driver-doctor",
  safari: "driver-install",
  uiautomator2: "driver-install",
  wincore: "decision-logic",
  xcuitest: "driver-doctor",
};

function androidGuidance(checks) {
  if (checks.javaOk === false || checks.javacOk === false) {
    return guidance("check-java", "java or javac failed its version check.",
      `${android}/references/java-configuration.md`, "android", "doctor");
  }
  if (checks.androidHomeExists === false) {
    return guidance("check-sdk-path", "The resolved Android SDK directory is missing.",
      `${android}/references/sdk-commandline-tools.md`, "android", "doctor");
  }
  if (checks.baseToolingOk === false || checks.sdkInventoryOk === false || checks.adbOk === false) {
    return guidance("check-android-tools", "Android tooling or SDK package validation failed.",
      `${android}/emulator-setup.md`, "android", "doctor");
  }
  if (checks.deviceInventoryOk === false || checks.avdInventoryOk === false) {
    return guidance("check-inventory", "Inventory failed. Verify visibility before assuming no target exists.",
      `${android}/references/device-emulator-validation.md`, "android");
  }
  if (checks.targetReady === false) {
    return guidance("check-target", "No connected device or configured AVD was found.",
      `${android}/references/device-emulator-validation.md`, "android");
  }
}

function nextStep(driver, { summary, appium, android: androidReport, xcode }) {
  if (summary.requiredOk) return guidance();

  const reference = `${setup}/references/${driver}/${driver}`;
  const driverContext = `${reference}-${driverReferences[driver]}.md`;
  if (driver === "flutter" && summary.hostSupported === false) {
    return guidance("check-flutter-host", "Select a supported host for this Flutter target.", driverContext, "host");
  }
  if (summary.windowsHost === false) {
    return guidance("require-windows", "Run Appium on the Windows desktop hosting the target app.",
      driverContext, "host");
  }
  if (summary.macHost === false) {
    return guidance("require-macos", "This driver requires a macOS host.",
      "contexts/platform/macos/profile.md", "host");
  }
  if (xcode && Object.values(xcode.checks).some((check) => !check.ok)) {
    const file = driver === "mac2" ? "xcode-command-line-tools" : "xcode-prereqs";
    return guidance("check-xcode", "Inspect the failed Xcode checks.",
      `contexts/platform/macos/${file}.md`, "xcode", "doctor");
  }
  if (androidReport) {
    if (driver === "uiautomator2" && (!androidReport.ok || androidReport.summary.requiredOk == null)) {
      return guidance("check-android-report", "Android prerequisite evidence is unavailable.",
        `${android}/emulator-setup.md`, "android");
    }
    const action = androidGuidance(androidReport.summary ?? summary);
    if (action) return action;
  }
  if (summary.supportedBrowserFound === false || summary.firefoxAvailable === false || summary.safaridriverOk === false) {
    const browser = driver === "gecko" ? "firefox" : driver;
    return guidance("check-browser", "Verify the requested browser or executable.",
      `contexts/browser/${browser}/prereqs.md`, "browser", "doctor");
  }

  // UiAutomator2 exposes the CLI probes directly. Other drivers use appiumDriverChecks.
  const version = appium.checks?.appiumVersion ?? appium.version;
  const list = appium.checks?.driverList ?? appium.drivers;
  const major = appium.appiumMajor ?? appium.major;
  if (summary.appiumHomeAccessBlocked) {
    return guidance("check-appium-home", "Verify Appium home access before changing the installation.",
      `${reference}-decision-logic.md`, "driver-list", "doctor");
  }
  if (!version.ok || !major || major < 3) {
    const local = appium.appiumMode === "local";
    return guidance("check-appium", local
      ? "Verify the project-local Appium package without global fallback or downloads."
      : "Verify the active Appium CLI and compatible version.",
      local ? `${setup}/profiles/local-npx.md` : `${setup}-basics.md`, "appium", "driver-list", "doctor");
  }
  if (!list.ok) {
    return guidance("check-driver-list", "Resolve listing errors before inferring a missing driver.",
      `${reference}-decision-logic.md`, "driver-list", "doctor");
  }
  if (!summary.driverInstalled) {
    return guidance("check-driver", "Confirm the driver is absent before installing it.",
      driverContext, "driver-list", "doctor");
  }
  if (driver === "flutter" && summary.driverCompatible === false) {
    return guidance("check-driver-version", "Check Flutter driver support for this target and Appium version.",
      driverContext, "appium", "driver-list", "doctor");
  }
  if (driver === "flutter" && summary.webDriverOk === false) {
    return guidance("check-webdriver", "Verify the absolute path to the matching browser driver.",
      driverContext, "browser");
  }
  if (summary.winCoreCompatible === false) {
    return guidance("check-driver-version", "Verify WinCore compatibility with the selected Appium version.",
      driverContext, "appium", "driver-list", "doctor");
  }
  if (driver === "uiautomator2" && !summary.driverVersion) {
    return guidance("check-driver-version", "The installed driver version could not be determined.",
      driverContext, "driver-list");
  }
  if (!summary.doctorRequiredOk && summary.doctorSupported !== false) {
    const context = ["espresso", "uiautomator2"].includes(driver)
      ? `${reference}-doctor-validation.md` : driverContext;
    return guidance("check-doctor", "Inspect the doctor result for required fixes or missing evidence.",
      context, "doctor");
  }
  return guidance("inspect-report", "Inspect unresolved prerequisite evidence.",
    `${reference}-decision-logic.md`, "environment");
}

export function withSetupGuidance(driver, report) {
  return { ...report, ...nextStep(driver, report) };
}
