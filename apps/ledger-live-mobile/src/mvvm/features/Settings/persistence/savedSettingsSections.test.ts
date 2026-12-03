import type { State } from "~/reducers/types";
import { INITIAL_STATE } from "~/reducers/settings";
import {
  SAVED_SETTINGS_SECTIONS,
  composeSavedSettings,
  createSavedSettingsSourcesSelector,
  savedSettingsChanged,
  splitSavedSettings,
  type SavedSettingsSection,
} from "./savedSettingsSections";

type SecuritySlice = { hideBalance: boolean; internal: string };

const makeState = (security: SecuritySlice, settings = INITIAL_STATE) =>
  ({ settings, security }) as unknown as State;

const readSecurity = (state: State) => (state as unknown as { security: SecuritySlice }).security;

const securitySection: SavedSettingsSection = {
  name: "security",
  keys: ["hideBalance"],
  selectSaved: readSecurity,
  restore: saved => ({ type: "security/restore", payload: saved }),
};

describe("savedSettingsSections", () => {
  it("has no section yet", () => {
    expect(SAVED_SETTINGS_SECTIONS).toEqual([]);
  });

  describe("without sections", () => {
    const state = makeState({ hideBalance: true, internal: "x" });

    it("saves the legacy settings as they are", () => {
      expect(composeSavedSettings(state)).toBe(state.settings);
    });

    it("gives the whole saved blob to the legacy settings", () => {
      const saved = { language: "fr", hideBalance: true };

      expect(splitSavedSettings(saved)).toEqual({ legacy: saved, restoreActions: [] });
    });

    it.each([null, undefined])("passes a %s saved blob through", saved => {
      expect(splitSavedSettings(saved)).toEqual({ legacy: saved, restoreActions: [] });
    });

    it("sees a change only when the legacy settings change", () => {
      const next = makeState({ hideBalance: false, internal: "x" }, state.settings);

      expect(savedSettingsChanged(state, next)).toBe(false);
      expect(
        savedSettingsChanged(state, makeState(readSecurity(state), { ...INITIAL_STATE })),
      ).toBe(true);
    });
  });

  describe("with a section", () => {
    const sections = [securitySection];

    it("adds only the section keys to the saved blob", () => {
      const saved = composeSavedSettings(makeState({ hideBalance: true, internal: "x" }), sections);

      expect(saved).toMatchObject({ hideBalance: true, language: INITIAL_STATE.language });
      expect(saved).not.toHaveProperty("internal");
    });

    it("sends the section keys to its restore action and the rest to the legacy settings", () => {
      expect(splitSavedSettings({ language: "fr", hideBalance: true }, sections)).toEqual({
        legacy: { language: "fr" },
        restoreActions: [{ type: "security/restore", payload: { hideBalance: true } }],
      });
    });

    it("gives back the same blob after a save and a load", () => {
      const state = makeState({ hideBalance: true, internal: "x" });
      const saved = composeSavedSettings(state, sections);
      const { legacy, restoreActions } = splitSavedSettings(saved, sections);
      const restoredSection = restoreActions[0].payload as Record<string, unknown>;

      expect({ ...legacy, ...restoredSection }).toEqual(saved);
    });

    it("sees a change when the section slice changes", () => {
      const state = makeState({ hideBalance: true, internal: "x" });
      const next = makeState({ hideBalance: false, internal: "x" }, state.settings);

      expect(savedSettingsChanged(state, next, sections)).toBe(true);
    });
  });

  describe("createSavedSettingsSourcesSelector", () => {
    const selectSources = createSavedSettingsSourcesSelector([securitySection]);
    const security = { hideBalance: true, internal: "x" };
    const state = makeState(security);

    it("returns the same sources while nothing saved changes", () => {
      const first = selectSources(state);

      expect(selectSources(makeState(security, state.settings))).toBe(first);
    });

    it("returns new sources when a section slice changes", () => {
      const first = selectSources(state);

      expect(selectSources(makeState({ ...security }, state.settings))).not.toBe(first);
    });
  });
});
