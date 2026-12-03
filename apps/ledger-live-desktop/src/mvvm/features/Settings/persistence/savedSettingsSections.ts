import type { UnknownAction } from "@reduxjs/toolkit";
import type { State } from "~/renderer/reducers";
import { settingsStoreSelector, type SettingsState } from "~/renderer/reducers/settings";

type SavedSettings = Record<string, unknown>;

export type SavedSettingsSection = {
  name: string;
  keys: readonly string[];
  selectSaved: (state: State) => SavedSettings;
  restore: (saved: SavedSettings) => UnknownAction;
};

export const SAVED_SETTINGS_SECTIONS: readonly SavedSettingsSection[] = [];

const pickKeys = (saved: SavedSettings, keys: readonly string[]): SavedSettings =>
  Object.fromEntries(Object.entries(saved).filter(([key]) => keys.includes(key)));

export const composeSavedSettings = (
  state: State,
  sections: readonly SavedSettingsSection[] = SAVED_SETTINGS_SECTIONS,
): SettingsState =>
  sections.reduce<SettingsState>(
    (saved, section) => ({ ...saved, ...pickKeys(section.selectSaved(state), section.keys) }),
    settingsStoreSelector(state),
  );

export const splitSavedSettings = <T extends SavedSettings>(
  saved: T,
  sections: readonly SavedSettingsSection[] = SAVED_SETTINGS_SECTIONS,
): { legacy: T; restoreActions: UnknownAction[] } => {
  const sectionKeys = new Set(sections.flatMap(section => section.keys));
  const legacy = Object.fromEntries(Object.entries(saved).filter(([key]) => !sectionKeys.has(key)));
  return {
    // Only section keys are removed, so the legacy part keeps the caller's shape.
    legacy: legacy as T,
    restoreActions: sections.map(section => section.restore(pickKeys(saved, section.keys))),
  };
};

export const savedSettingsChanged = (
  prev: State,
  next: State,
  sections: readonly SavedSettingsSection[] = SAVED_SETTINGS_SECTIONS,
): boolean =>
  prev.settings !== next.settings ||
  sections.some(section => section.selectSaved(prev) !== section.selectSaved(next));
