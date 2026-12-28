import assert from "node:assert/strict";
import test from "node:test";
import { replaceWebviewLocalStorageSeeds } from "./webviewLocalStorageSeeds";

const perps = {
  hostnamePrefix: "perps.",
  entries: { firstTimeDone: "true", perpsFeatureFlagOverrides: "{}" },
};

test("sends nothing when no init seeded", () => {
  assert.deepEqual(replaceWebviewLocalStorageSeeds([]), []);
});

test("sends the first seed as is", () => {
  assert.deepEqual(replaceWebviewLocalStorageSeeds([], perps), [perps]);
});

test("removes the keys the next seed no longer writes", () => {
  const next = { hostnamePrefix: "perps.", entries: { firstTimeDone: "true" } };
  assert.deepEqual(replaceWebviewLocalStorageSeeds([perps], next), [
    { hostnamePrefix: "perps.", entries: {}, removedKeys: ["perpsFeatureFlagOverrides"] },
    next,
  ]);
});

test("removes every earlier key on another prefix", () => {
  const next = { hostnamePrefix: "swap.", entries: { firstTimeDone: "true" } };
  assert.deepEqual(replaceWebviewLocalStorageSeeds([perps], next), [
    {
      hostnamePrefix: "perps.",
      entries: {},
      removedKeys: ["firstTimeDone", "perpsFeatureFlagOverrides"],
    },
    next,
  ]);
});

test("removes every earlier key when the next init has no seed", () => {
  assert.deepEqual(replaceWebviewLocalStorageSeeds([perps]), [
    {
      hostnamePrefix: "perps.",
      entries: {},
      removedKeys: ["firstTimeDone", "perpsFeatureFlagOverrides"],
    },
  ]);
});

test("keeps removals while no init writes the key again", () => {
  const swap = { hostnamePrefix: "swap.", entries: { swapKey: "1" } };
  const afterSwap = replaceWebviewLocalStorageSeeds([perps], swap);
  const perpsWithoutOverrides = { hostnamePrefix: "perps.", entries: { firstTimeDone: "true" } };
  assert.deepEqual(replaceWebviewLocalStorageSeeds(afterSwap, perpsWithoutOverrides), [
    { hostnamePrefix: "perps.", entries: {}, removedKeys: ["perpsFeatureFlagOverrides"] },
    { hostnamePrefix: "swap.", entries: {}, removedKeys: ["swapKey"] },
    perpsWithoutOverrides,
  ]);
});

test("drops a removal once a seed writes the key again", () => {
  const afterReset = replaceWebviewLocalStorageSeeds([perps]);
  assert.deepEqual(replaceWebviewLocalStorageSeeds(afterReset, perps), [perps]);
});
