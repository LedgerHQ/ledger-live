import type { SettingsPort } from "@features/flow-settings";
import type { AppLockAction, SecuritySettingsValues, SecurityUpdate } from "./types";

/** What a change of a Security setting does in the app. One method per setting. */
export type SecuritySideEffects = Readonly<{
  setHideBalance(value: boolean): void;
  setMevProtection(value: boolean): void;
  setAutoLockTimeout(timeout: number): void;
  setBiometricsEnabled(value: boolean): void;
}>;

/**
 * The port the app provides to the Security section: its values, its changes, and the one thing
 * only the app can start, a password flow.
 */
export type SecuritySettingsPort = SettingsPort<SecuritySettingsValues, SecurityUpdate> &
  Readonly<{
    requestAppLock(action: AppLockAction): void;
  }>;

export type RemovePasswordResult = "removed" | "incorrectPassword";

/** How the password dialogs check and store the password, on the platforms that show them. */
export type PasswordStoragePort = Readonly<{
  setPassword(password: string): Promise<void>;
  removePassword(currentPassword: string): Promise<RemovePasswordResult>;
  isPasswordCorrect(password: string): Promise<boolean>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
}>;
