import { setTimeout as wait } from "node:timers/promises";
import { createTransport, identityUrl } from "@devtools/transport";
import { matchApps, pickOnlyApp, waitForApps } from "./apps.ts";
import { startRunningApp, type RunningApp } from "../mocks/runningApp.ts";

const RECONNECTION_GAP_MS = 200;
const RECONNECTION_WINDOW_MS = 1_000;
const LONGER_THAN_THE_TEST_MS = 60_000;

function connectSecondDesktopApp(hubUrl: string) {
  const transport = createTransport(
    {
      url: identityUrl(hubUrl, { role: "host", id: "lld", platform: "desktop", version: "2.0.0" }),
      origin: "lld",
      reconnection: { enabled: false },
    },
    { onReceive: () => {} },
  );
  transport.connect();
  return transport;
}

describe("waitForApps", () => {
  let running: RunningApp;

  beforeEach(async () => {
    running = await startRunningApp();
  });

  afterEach(() => running.stop());

  it.each(["lld", "desktop"])(
    'GIVEN two desktop apps that reconnect one after the other, WHEN "%s" is selected, THEN it should find both',
    async selector => {
      // GIVEN
      const search = waitForApps(running.hubUrl, selector, {
        timeoutMs: RECONNECTION_WINDOW_MS,
        appsAreReconnecting: true,
      });
      await wait(RECONNECTION_GAP_MS);
      const secondApp = connectSecondDesktopApp(running.hubUrl);

      // WHEN
      const apps = await search;
      secondApp.disconnect();

      // THEN
      expect(apps).toHaveLength(2);
    },
  );

  it("GIVEN a connected app, WHEN its number is selected, THEN it should not wait for other apps", async () => {
    // GIVEN
    const [{ id }] = await waitForApps(running.hubUrl, "lld", {
      timeoutMs: RECONNECTION_WINDOW_MS,
      appsAreReconnecting: false,
    });

    // WHEN
    const apps = await waitForApps(running.hubUrl, id, {
      timeoutMs: LONGER_THAN_THE_TEST_MS,
      appsAreReconnecting: true,
    });

    // THEN
    expect(apps.map(app => app.id)).toEqual([id]);
  });

  it("GIVEN no mobile app, WHEN one is awaited, THEN it should fail after the timeout", async () => {
    // GIVEN / WHEN / THEN
    await expect(
      waitForApps(running.hubUrl, "lwm", { timeoutMs: 50, appsAreReconnecting: false }),
    ).rejects.toMatchObject({ code: "NO_APP" });
  });
});

describe("matchApps", () => {
  const ios = { id: "1", appId: "lwm", name: "lwm ios 4.0.0" };
  const android = { id: "2", appId: "lwm", name: "lwm android 4.0.0" };

  it.each([
    { selector: undefined, expected: [ios, android] },
    { selector: "lwm", expected: [ios, android] },
    { selector: "android", expected: [android] },
    { selector: "1", expected: [ios] },
    { selector: "lld", expected: [] },
  ])(
    "GIVEN two apps, WHEN $selector is selected, THEN it should keep the matching ones",
    ({ selector, expected }) => {
      // GIVEN / WHEN / THEN
      expect(matchApps([ios, android], selector)).toEqual(expected);
    },
  );

  it("GIVEN two matching apps, WHEN only one is expected, THEN it should ask to pick one", () => {
    // GIVEN / WHEN / THEN
    expect(() => pickOnlyApp([ios, android])).toThrow("pick one with --app");
  });
});
