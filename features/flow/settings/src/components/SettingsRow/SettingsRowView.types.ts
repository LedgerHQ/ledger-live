import type { SettingsRowProps } from "./SettingsRow.types";

export type SettingsRowViewProps = Readonly<
  Omit<SettingsRowProps, "settingId"> & {
    /** Set only when the whole row opens something: chevron or external link, row enabled. */
    onPress?: () => void;
    /** Set only for an enabled toggle row: flips the toggle. Mobile presses the whole row with it. */
    onTogglePress?: () => void;
    toggleTestID?: string;
  }
>;
