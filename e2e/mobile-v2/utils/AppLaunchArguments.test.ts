import assert from "node:assert/strict";
import test from "node:test";
import { setAppBroadcastLaunchArgument } from "@e2e-mobile/utils/AppLaunchArguments";
import { testCapabilities } from "@e2e-mobile/utils/testCapabilities";

const androidCaps = () =>
  testCapabilities({
    "appium:optionalIntentArguments": "-e detox_server ws://x -e disable_broadcast 1 -e mock 0",
  });

const iosCaps = () =>
  testCapabilities({
    "appium:processArguments": { args: ["-detoxServer", "ws://x", "-disable_broadcast", "1"] },
  });

test("lets the Android app broadcast and keeps its other intent arguments", () => {
  const caps = androidCaps();

  setAppBroadcastLaunchArgument(caps, { disabled: false });

  assert.equal(
    caps["appium:optionalIntentArguments"],
    "-e detox_server ws://x -e disable_broadcast 0 -e mock 0",
  );
});

test("lets the iOS app broadcast and keeps its other process arguments", () => {
  const caps = iosCaps();

  setAppBroadcastLaunchArgument(caps, { disabled: false });

  assert.deepEqual(caps["appium:processArguments"], {
    args: ["-detoxServer", "ws://x", "-disable_broadcast", "0"],
  });
});

test("disables broadcast again on capabilities a previous attempt enabled", () => {
  const android = androidCaps();
  const ios = iosCaps();

  for (const caps of [android, ios]) {
    setAppBroadcastLaunchArgument(caps, { disabled: false });
    setAppBroadcastLaunchArgument(caps, { disabled: true });
  }

  assert.match(String(android["appium:optionalIntentArguments"]), /-e disable_broadcast 1 /);
  assert.deepEqual(ios["appium:processArguments"], {
    args: ["-detoxServer", "ws://x", "-disable_broadcast", "1"],
  });
});

test("throws when the platform config passes no disable_broadcast argument", () => {
  const missing = [
    testCapabilities(),
    testCapabilities({ "appium:optionalIntentArguments": "-e mock 0" }),
    testCapabilities({ "appium:processArguments": { args: ["-disable_broadcast"] } }),
  ];

  for (const caps of missing) {
    assert.throws(
      () => setAppBroadcastLaunchArgument(caps, { disabled: true }),
      /disable_broadcast/,
    );
  }
});
