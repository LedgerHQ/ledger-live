import type { SettingsRowProps } from "@features/flow-settings";
import type { SecurityRowId } from "./logic/securityRows";
import type { BiometricKind } from "./types";

/** `biometricKind` is only set on the biometrics row, where it picks the icon. */
export type SecurityRowViewProps = Readonly<
  Omit<SettingsRowProps, "icon" | "settingId"> & {
    id: SecurityRowId;
    biometricKind?: BiometricKind;
  }
>;

export type SecurityViewProps = Readonly<{
  rows: readonly SecurityRowViewProps[];
  testID?: string;
}>;

export type SecurityProps = Readonly<{ testID?: string }>;
