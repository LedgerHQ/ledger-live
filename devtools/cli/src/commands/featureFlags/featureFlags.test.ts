import type { AppConnection } from "../../connection/appConnection.ts";
import { startRunningApp, type RunningApp } from "../../mocks/runningApp.ts";
import {
  getFlags,
  listFlags,
  parseFlagValue,
  resetAllFlags,
  resetFlags,
  setFlag,
  toggleFlags,
} from "./featureFlags.ts";

const FLAG = "deviceOnboarding";

describe("feature flags of a running app", () => {
  let running: RunningApp;
  let app: AppConnection;

  const overrides = () => running.store.getState().featureFlags.overrides;

  beforeEach(async () => {
    running = await startRunningApp();
    app = running.app;
  });

  afterEach(() => running.stop());

  it("GIVEN a running app, WHEN a flag is toggled, THEN it should override only its enabled field", async () => {
    // GIVEN
    const [before] = await getFlags(app, [FLAG]);
    const enabled = !before.value.enabled;

    // WHEN
    const [flag] = await toggleFlags(app, [FLAG], enabled);

    // THEN
    expect(flag).toEqual({ id: FLAG, overridden: true, value: { ...before.value, enabled } });
    expect(overrides()).toEqual({ [FLAG]: { ...before.value, enabled } });
  });

  it("GIVEN an overridden flag, WHEN it is reset, THEN it should resolve to its previous value", async () => {
    // GIVEN
    const [before] = await getFlags(app, [FLAG]);
    await toggleFlags(app, [FLAG], !before.value.enabled);

    // WHEN
    const [flag] = await resetFlags(app, [FLAG]);

    // THEN
    expect(flag).toEqual(before);
    expect(overrides()).toEqual({});
  });

  it("GIVEN an overridden flag, WHEN every flag is reset, THEN it should return the flags it cleared", async () => {
    // GIVEN
    await toggleFlags(app, [FLAG], true);

    // WHEN
    const cleared = await resetAllFlags(app);

    // THEN
    expect(cleared.map(flag => flag.id)).toEqual([FLAG]);
    expect((await listFlags(app)).some(flag => flag.overridden)).toBe(false);
  });

  it("GIVEN a value that excludes the app version, WHEN it is set, THEN it should report that the flag stays disabled", async () => {
    // GIVEN
    const value = { enabled: true, desktop_version: "<1.0.0" };

    // WHEN / THEN
    await expect(setFlag(app, FLAG, value)).rejects.toMatchObject({
      code: "STILL_NOT_APPLIED",
    });
  });

  it("GIVEN a misspelled flag, WHEN it is toggled, THEN it should fail with UNKNOWN_FLAG and override nothing", async () => {
    // GIVEN / WHEN / THEN
    await expect(toggleFlags(app, ["deviceOnbording"], true)).rejects.toMatchObject({
      code: "UNKNOWN_FLAG",
    });
    expect(overrides()).toEqual({});
  });
});

describe("parseFlagValue", () => {
  it.each(["not json", "[]", "{}", '{"enabled":"yes"}'])(
    "GIVEN %s, WHEN it is parsed, THEN it should be rejected",
    json => {
      // GIVEN / WHEN / THEN
      expect(() => parseFlagValue(json)).toThrow('boolean "enabled"');
    },
  );
});
