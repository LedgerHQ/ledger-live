import type { SettingsAboutRowId } from "./SettingsAbout.types";

/**
 * What the About section needs from the app: its version, the localized terms URL, the feedback
 * action and the row tracking. Desktop also provides the developer unlock. Mobile also provides
 * the store review page; desktop leaves it out, so it has no rate row.
 */
export type SettingsAboutPort = Readonly<{
  version: string;
  termsUrl: string;
  /** Called on the fifth tap on the version row. The row is not pressable when this is unset. */
  unlockDeveloperTools?(): void;
  /**
   * Opens the feedback flow: the ratings modal on mobile, the feedback form in the browser on
   * desktop. The feedback row is shown only when this is set.
   */
  feedback?(): void;
  /**
   * Store page where the user can rate the app, and the store's name for the row title (e.g.
   * "App Store"). The rate row is shown only when this is set.
   */
  storeReview?: Readonly<{ url: string; storeName: string }>;
  /** Called with the id of each row the user selects, so the app can track it. */
  onRowSelect?(rowId: SettingsAboutRowId): void;
}>;
