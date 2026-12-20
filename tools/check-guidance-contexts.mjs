// Maintainer-only check. Check generated setup and WDA paths against Renma's
// transitive composition, including the references owned by Android setup.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { walkRepositoryFiles } from "./validate-repository.mjs";
import { fileURLToPath } from "node:url";
import { wdaGuidance } from "./appium/troubleshooting/scripts/collect-wda-diagnostics.mjs";
import { withSetupGuidance } from "./appium/setup/scripts/setup-guidance.mjs";

const root = new URL("../", import.meta.url);
const manifest = new URL(import.meta.resolve("renma/package.json"));
const cli = fileURLToPath(new URL(JSON.parse(readFileSync(manifest, "utf8")).bin.renma, manifest));

function* blockers(driver) {
  const ok = { ok: true };
  const failed = { ok: false };
  for (const appiumMode of ["global", "local"]) {
    yield { appium: { appiumMode, checks: { appiumVersion: failed } } };
  }
  const checks = { appiumVersion: ok, driverList: ok };
  const appium = { checks, appiumMajor: 4 };
  yield { appium: { ...appium, checks: { ...checks, driverList: failed } } };
  yield { appium, summary: { driverInstalled: false } };
  yield { appium, summary: { driverInstalled: true, driverVersion: "1.0.0", doctorRequiredOk: false } };
  if (driver === "uiautomator2") {
    yield { appium, summary: { appiumHomeAccessBlocked: true } };
    yield { appium, summary: { driverInstalled: true, driverVersion: "" } };
    yield { android: failed };
  }
  if (["espresso", "uiautomator2"].includes(driver)) {
    const fields = ["javaOk", "androidHomeExists", "sdkInventoryOk", "deviceInventoryOk"];
    if (driver === "uiautomator2") fields.push("targetReady");
    for (const field of fields) {
      const summary = { requiredOk: false, [field]: false };
      yield driver === "espresso" ? { android: {}, summary } : { android: { ok: true, summary } };
    }
  }
  if (driver === "flutter") {
    yield { summary: { hostSupported: false } };
    yield { appium, summary: { driverInstalled: true, driverCompatible: false } };
    yield { appium, summary: { driverInstalled: true, webDriverOk: false } };
  }
  if (driver === "wincore") {
    yield { summary: { windowsHost: false } };
    yield { appium, summary: { driverInstalled: true, winCoreCompatible: false } };
  }
  if (["mac2", "safari", "xcuitest"].includes(driver)) yield { summary: { macHost: false } };
  if (["mac2", "xcuitest"].includes(driver)) yield { xcode: { checks: { license: failed } } };
  const browser = { chromium: "supportedBrowserFound", gecko: "firefoxAvailable", safari: "safaridriverOk" }[driver];
  if (browser) yield { summary: { [browser]: false } };
}

function* guidanceCases(skill) {
  if (skill === "appium-troubleshooting") {
    yield wdaGuidance({ inputsOk: false });
    for (const httpOk of [true, false]) {
      yield wdaGuidance({ inputsOk: true, wdaStatusOk: false, wdaStatusHttpOk: httpOk });
    }
    for (const signal of ["signingError", "xcodebuildFailed", "proxyFailure"]) {
      yield wdaGuidance({ inputsOk: true, failureSignals: { [signal]: true } });
    }
    return;
  }
  const driver = skill.slice("setup-".length);
  for (const report of blockers(driver)) {
    yield withSetupGuidance(driver, { summary: {}, ...report });
  }
}

const skills = new Map();
for (const file of walkRepositoryFiles(fileURLToPath(root), "skills")) {
  if (!file.endsWith("/SKILL.md")) continue;
  const name = file.split("/").at(-2);
  // Integration skills also use setup-* names but have no driver doctor guidance.
  if (!file.startsWith("skills/setup/drivers/") && name !== "appium-troubleshooting") continue;
  assert.ok(!skills.has(name), `Duplicate skill: ${name}`);
  skills.set(name, file);
}
assert.ok(skills.has("appium-troubleshooting"), "Missing troubleshooting skill");
assert.ok(skills.size > 1, "No driver setup skills found");
for (const [skill, file] of skills) {
  const args = ["graph", ".", "--view", "composition", "--focus", file, "--json"];
  const { composition } = JSON.parse(execFileSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" }));
  assert.ok(composition.requiredComplete && composition.optionalComplete && composition.cycleFree,
    `${skill} has incomplete or cyclic context declarations`);
  const declared = new Set([...composition.requiredAssets, ...composition.optionalAssets]
    .filter((asset) => asset.kind === "context").map((asset) => asset.sourcePath));
  const used = new Set();
  for (const { nextActions } of guidanceCases(skill)) {
    assert.ok(nextActions.length, `${skill} returned no guidance for a blocker`);
    for (const { id, context } of nextActions) {
      assert.ok(declared.has(context), `${skill} / ${id} returned undeclared context ${context}`);
      used.add(context);
    }
  }
  console.log(`${skill} resolved ${used.size} guidance paths`);
}
