import type { SettingsRowProps } from "@features/flow-settings";
import type { PasswordDialogProps } from "./components/PasswordDialog/PasswordDialog.types";
import type { SecurityRowId } from "./logic/securityRows";
import type { AppLockAction, BiometricKind } from "./types";

/** `biometricKind` is only set on the biometrics row, where it picks the icon. */
export type SecurityRowViewProps = Readonly<
  Omit<SettingsRowProps, "icon" | "settingId"> & {
    id: SecurityRowId;
    biometricKind?: BiometricKind;
  }
>;

/** `passwordDialog` is set on the platforms where the section shows its own password dialogs. */
export type SecurityViewProps = Readonly<{
  rows: readonly SecurityRowViewProps[];
  passwordDialog?: PasswordDialogProps;
  testID?: string;
}>;

/** What a press on App lock or Change password starts, and the dialog it may open. */
export type AppLockFlow = Readonly<{
  requestAppLock: (action: AppLockAction) => void;
  passwordDialog?: PasswordDialogProps;
}>;

export type SecurityProps = Readonly<{ testID?: string }>;
