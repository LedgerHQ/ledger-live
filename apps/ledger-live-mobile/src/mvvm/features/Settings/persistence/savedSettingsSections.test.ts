import type { State } from "~/reducers/types";
import {
  composeSavedSettings,
  createSavedSettingsSourcesSelector,
  savedSettingsChanged,
  splitSavedSettings,
  type SavedSettingsSection,
} from "./savedSettingsSections";

const privacySection: SavedSettingsSection = {
  keys: ["shareAnalytics", "crashReporting"],
  selectSlice: state => (state as unknown as { privacy: unknown }).privacy,
  toSaved: slice => ({ ...(slice as Record<string, unknown>) }),
  restore: saved => ({ type: "privacy/restore", payload: saved }),
};

const stateOf = (settings: object, privacy: object = {}) =>
  ({ settings, privacy }) as unknown as State;

describe("saved settings sections", () => {
  it("passes a missing blob through", () => {
    expect(splitSavedSettings(null, [])).toEqual({ legacy: null, sectionActions: [] });
    expect(splitSavedSettings(undefined, [])).toEqual({ legacy: undefined, sectionActions: [] });
  });

  describe("without a section", () => {
    it("saves the legacy settings as they are", () => {
      const settings = { theme: "dark", shareAnalytics: true };

      expect(composeSavedSettings(stateOf(settings), [])).toEqual(settings);
    });

    it("sends everything to the legacy settings and restores nothing", () => {
      const saved = { theme: "dark", unknown: 1 };

      expect(splitSavedSettings(saved, [])).toEqual({ legacy: saved, sectionActions: [] });
    });

    it("saves when the legacy settings change only", () => {
      const settings = { theme: "dark" };

      expect(savedSettingsChanged(stateOf(settings), stateOf(settings), [])).toBe(false);
      expect(savedSettingsChanged(stateOf(settings), stateOf({ ...settings }), [])).toBe(true);
    });
  });

  describe("with a section", () => {
    const sections = [privacySection];

    it("saves the section next to the legacy settings", () => {
      const state = stateOf({ theme: "dark" }, { shareAnalytics: true, crashReporting: false });

      expect(composeSavedSettings(state, sections)).toEqual({
        theme: "dark",
        shareAnalytics: true,
        crashReporting: false,
      });
    });

    it("gives its keys to the section and the rest to the legacy settings", () => {
      const saved = { theme: "dark", shareAnalytics: true, unknown: 1 };

      expect(splitSavedSettings(saved, sections)).toEqual({
        legacy: { theme: "dark", unknown: 1 },
        sectionActions: [{ type: "privacy/restore", payload: { shareAnalytics: true } }],
      });
    });

    it("round-trips what it saves", () => {
      const state = stateOf({ theme: "dark" }, { shareAnalytics: true, crashReporting: false });

      const { legacy, sectionActions } = splitSavedSettings(
        composeSavedSettings(state, sections),
        sections,
      );

      expect(legacy).toEqual({ theme: "dark" });
      expect(sectionActions).toEqual([
        { type: "privacy/restore", payload: { shareAnalytics: true, crashReporting: false } },
      ]);
    });

    it("saves when the section changes only", () => {
      const settings = { theme: "dark" };

      expect(
        savedSettingsChanged(stateOf(settings, { a: 1 }), stateOf(settings, { a: 1 }), sections),
      ).toBe(true);
      const privacy = { a: 1 };
      expect(
        savedSettingsChanged(stateOf(settings, privacy), stateOf(settings, privacy), sections),
      ).toBe(false);
    });
  });
});

describe("createSavedSettingsSourcesSelector", () => {
  const select = createSavedSettingsSourcesSelector([privacySection]);

  it("stays the same while no source changes", () => {
    const settings = { theme: "dark" };
    const privacy = { a: 1 };

    expect(select(stateOf(settings, privacy))).toBe(select(stateOf(settings, privacy)));
  });

  it("changes when the legacy settings or the section change", () => {
    const first = select(stateOf({ theme: "dark" }, { a: 1 }));

    expect(select(stateOf({ theme: "light" }, { a: 1 }))).not.toBe(first);
  });
});
