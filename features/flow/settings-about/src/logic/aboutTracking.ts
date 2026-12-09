import { SETTINGS_TRACKING_PAGES, trackSettingsButton } from "@features/flow-settings";
import type { SettingsAboutRowId } from "../SettingsAbout.types";

/** The `button` values of the tracking plan. The other rows send nothing. */
const ROW_BUTTONS: Readonly<Partial<Record<SettingsAboutRowId, string>>> = {
  terms: "terms and conditions",
  feedback: "give us feedback",
  x: "follow us on x",
  github: "review our github",
};

/** The tracking plan event of an About row, for the port's `onRowSelect`. */
export function trackAboutRowSelect(rowId: SettingsAboutRowId): void {
  const button = ROW_BUTTONS[rowId];
  if (button) trackSettingsButton({ button, page: SETTINGS_TRACKING_PAGES.about });
}
