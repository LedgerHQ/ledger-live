import type { AppConnection } from "../../connection/appConnection.ts";
import { startRunningApp, type RunningApp } from "../../mocks/runningApp.ts";
import { getLanguage, getTheme, setLanguage, setTheme } from "./settings.ts";

describe("settings of a running app", () => {
  let running: RunningApp;

  beforeEach(async () => {
    running = await startRunningApp();
  });

  afterEach(() => running.stop());

  it("GIVEN a dark app, WHEN the light theme is set, THEN it should change the theme of the app", async () => {
    // GIVEN
    expect(await getTheme(running.app)).toBe("dark");

    // WHEN
    const theme = await setTheme(running.app, "light");

    // THEN
    expect(theme).toBe("light");
    expect(running.store.getState().settingsTheme.theme).toBe("light");
  });

  it("GIVEN an app in the system language, WHEN French is set, THEN it should change the language of the app", async () => {
    // GIVEN
    expect(await getLanguage(running.app)).toBe("system");

    // WHEN
    const language = await setLanguage(running.app, "fr");

    // THEN
    expect(language).toBe("fr");
    expect(running.store.getState().settingsLanguage.language).toBe("fr");
  });

  it("GIVEN an app in French, WHEN the system language is set, THEN it should clear the language of the app", async () => {
    // GIVEN
    await setLanguage(running.app, "fr");

    // WHEN
    const language = await setLanguage(running.app, "system");

    // THEN
    expect(language).toBe("system");
    expect(running.store.getState().settingsLanguage.language).toBeNull();
  });

  it.each([
    { setting: "theme", set: setTheme },
    { setting: "language", set: setLanguage },
  ])(
    "GIVEN an unknown $setting, WHEN it is set, THEN it should fail with INVALID_VALUE and change nothing",
    async ({ set }) => {
      // GIVEN
      const before = running.store.getState();

      // WHEN / THEN
      await expect(set(running.app, "unknown")).rejects.toMatchObject({ code: "INVALID_VALUE" });
      expect(running.store.getState()).toEqual(before);
    },
  );

  it("GIVEN an app without settings, WHEN its theme is read, THEN it should fail with UNREADABLE_STATE", async () => {
    // GIVEN
    const app: AppConnection = { readState: async () => ({}), dispatch: () => {}, close: () => {} };

    // WHEN / THEN
    await expect(getTheme(app)).rejects.toMatchObject({ code: "UNREADABLE_STATE" });
  });
});
