// Maintainer-only check. Exercise the helper's generated paths against Renma's
// transitive composition, including the references owned by Android setup.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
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
    for (const field of ["javaOk", "androidHomeExists", "sdkInventoryOk", "deviceInventoryOk", "targetReady"]) {
      const summary = { requiredOk: false, [field]: false };
      yield driver === "espresso" ? { android: {}, summary } : { android: { ok: true, summary } };
    }
  }
  if (["mac2", "safari", "xcuitest"].includes(driver)) yield { summary: { macHost: false } };
  if (["mac2", "xcuitest"].includes(driver)) yield { xcode: { checks: { license: failed } } };
  const browser = { chromium: "supportedBrowserFound", gecko: "firefoxAvailable", safari: "safaridriverOk" }[driver];
  if (browser) yield { summary: { [browser]: false } };
}

const skills = readdirSync(new URL("skills/", root)).filter((name) => name.startsWith("setup-"));
assert.ok(skills.length, "No driver setup skills found");
for (const skill of skills) {
  const args = ["graph", ".", "--view", "composition", "--focus", `skills/${skill}/SKILL.md`, "--json"];
  const { composition } = JSON.parse(execFileSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" }));
  assert.ok(composition.requiredComplete && composition.optionalComplete && composition.cycleFree,
    `${skill} has incomplete or cyclic context declarations`);
  const declared = new Set([...composition.requiredAssets, ...composition.optionalAssets]
    .filter((asset) => asset.kind === "context").map((asset) => asset.sourcePath));
  const driver = skill.slice("setup-".length);
  const used = new Set();
  for (const report of blockers(driver)) {
    const { nextActions } = withSetupGuidance(driver, { summary: {}, ...report });
    assert.ok(nextActions.length, `${skill} returned no guidance for a blocker`);
    for (const { id, context } of nextActions) {
      assert.ok(declared.has(context), `${skill} / ${id} returned undeclared context ${context}`);
      used.add(context);
    }
  }
  console.log(`${skill} resolved ${used.size} guidance paths`);
}
