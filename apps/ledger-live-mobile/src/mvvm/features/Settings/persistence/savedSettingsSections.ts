import type { UnknownAction } from "@reduxjs/toolkit";
import type { State } from "~/reducers/types";

type SavedSettings = Record<string, unknown>;

/**
 * A group of settings owned by a package. Saved in the same `settings` blob as the legacy
 * settings, under its own keys, so the file stays readable by the version before.
 */
export type SavedSettingsSection = Readonly<{
  /** Saved keys of the section, the only ones `restore` receives. */
  keys: readonly string[];
  /** The slice of the store holding the section; its identity changing triggers a save. */
  selectSlice: (state: State) => unknown;
  toSaved: (slice: unknown) => SavedSettings;
  restore: (saved: SavedSettings) => UnknownAction;
}>;

/** Empty until the first settings move out of the app. */
export const SAVED_SETTINGS_SECTIONS: readonly SavedSettingsSection[] = [];

export function composeSavedSettings(
  state: State,
  sections: readonly SavedSettingsSection[] = SAVED_SETTINGS_SECTIONS,
): SavedSettings {
  return sections.reduce<SavedSettings>(
    (saved, section) => ({ ...saved, ...section.toSaved(section.selectSlice(state)) }),
    { ...state.settings },
  );
}

export function splitSavedSettings<Saved extends SavedSettings | null | undefined>(
  saved: Saved,
  sections: readonly SavedSettingsSection[] = SAVED_SETTINGS_SECTIONS,
): Readonly<{ legacy: Saved; sectionActions: UnknownAction[] }> {
  if (!saved || sections.length === 0) return { legacy: saved, sectionActions: [] };
  const sectionKeys = new Set(sections.flatMap(section => section.keys));
  const legacy = Object.fromEntries(Object.entries(saved).filter(([key]) => !sectionKeys.has(key)));
  const sectionActions = sections.map(section =>
    section.restore(
      Object.fromEntries(section.keys.filter(key => key in saved).map(key => [key, saved[key]])),
    ),
  );
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return { legacy: legacy as Saved, sectionActions };
}

export function savedSettingsChanged(
  prev: State,
  next: State,
  sections: readonly SavedSettingsSection[] = SAVED_SETTINGS_SECTIONS,
): boolean {
  return (
    prev.settings !== next.settings ||
    sections.some(section => section.selectSlice(prev) !== section.selectSlice(next))
  );
}

/** Stable while neither the legacy settings nor a section slice changes, so a hook can depend on it. */
export function createSavedSettingsSourcesSelector(
  sections: readonly SavedSettingsSection[] = SAVED_SETTINGS_SECTIONS,
) {
  let last: readonly unknown[] = [];
  return (state: State): readonly unknown[] => {
    const next = [state.settings, ...sections.map(section => section.selectSlice(state))];
    if (next.length === last.length && next.every((source, i) => source === last[i])) return last;
    last = next;
    return last;
  };
}
