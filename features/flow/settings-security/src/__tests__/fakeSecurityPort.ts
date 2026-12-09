import { createFakePort } from "@features/flow-settings/testing";
import type { PasswordStoragePort, RemovePasswordResult, SecuritySettingsPort } from "../ports";
import type { SecuritySettingsValues, SecurityUpdate } from "../types";

const DEFAULT_SECURITY_VALUES: SecuritySettingsValues = {
  hideBalance: false,
  mevProtection: false,
  passwordSet: false,
  autoLockTimeout: 10,
  biometricKind: null,
  biometricsEnabled: false,
  biometricsRequirePassword: false,
};

/** A port for tests: values change with each update, and the app-only actions are recorded. */
export function createFakeSecurityPort(initial?: Partial<SecuritySettingsValues>) {
  const { port, updates } = createFakePort<SecuritySettingsValues, SecurityUpdate>(
    DEFAULT_SECURITY_VALUES,
    initial,
  );
  const requestAppLock = jest.fn();
  const setPassword = jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined);
  const removePassword = jest
    .fn<Promise<RemovePasswordResult>, [string]>()
    .mockResolvedValue("removed");
  const isPasswordCorrect = jest.fn<Promise<boolean>, [string]>().mockResolvedValue(true);
  const changePassword = jest.fn<Promise<void>, [string, string]>().mockResolvedValue(undefined);

  const securityPort: SecuritySettingsPort & PasswordStoragePort = {
    get values() {
      return port.values;
    },
    setValue: port.setValue,
    requestAppLock,
    setPassword,
    removePassword,
    isPasswordCorrect,
    changePassword,
  };

  return {
    port: securityPort,
    updates,
    requestAppLock,
    setPassword,
    removePassword,
    isPasswordCorrect,
    changePassword,
  };
}
