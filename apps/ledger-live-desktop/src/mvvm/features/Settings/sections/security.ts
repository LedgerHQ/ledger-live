import { useCallback, useMemo } from "react";
import {
  applySecurityUpdate,
  type AppLockAction,
  type PasswordStoragePort,
  type RemovePasswordResult,
  type SecuritySettingsPort,
  type SecuritySettingsValues,
  type SecuritySideEffects,
  type SecurityUpdate,
} from "@features/flow-settings-security";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { setHasPassword } from "~/renderer/actions/application";
import { openModal } from "~/renderer/actions/modals";
import { setAutoLockTimeout, setDiscreetMode, setMevProtection } from "~/renderer/actions/settings";
import { hasPasswordSelector } from "~/renderer/reducers/application";
import { isEncryptionKeyCorrect, removeEncryptionKey, setEncryptionKey } from "~/renderer/storage";
import {
  autoLockTimeoutSelector,
  discreetModeSelector,
  mevProtectionSelector,
} from "~/renderer/reducers/settings";

/**
 * The Security section's part of the settings port: its values from the legacy store, its
 * changes as the legacy dispatches, the existing modals for the app flows, and the encryption
 * key the password dialogs check, set, change and remove.
 */
export function useSecuritySettingsAdapter(): SecuritySettingsPort & PasswordStoragePort {
  const dispatch = useDispatch();
  const hideBalance = useSelector(discreetModeSelector);
  const mevProtection = useSelector(mevProtectionSelector);
  const passwordSet = useSelector(hasPasswordSelector);
  const autoLockTimeout = useSelector(autoLockTimeoutSelector);

  const values = useMemo<SecuritySettingsValues>(
    () => ({
      hideBalance,
      mevProtection,
      passwordSet,
      autoLockTimeout,
      biometricKind: null,
      biometricsEnabled: false,
      biometricsRequirePassword: false,
    }),
    [hideBalance, mevProtection, passwordSet, autoLockTimeout],
  );

  const effects = useMemo<SecuritySideEffects>(
    () => ({
      setHideBalance: value => dispatch(setDiscreetMode(value)),
      setMevProtection: value => dispatch(setMevProtection(value)),
      setAutoLockTimeout: timeout => dispatch(setAutoLockTimeout(timeout)),
      // Desktop has no biometrics row: the section never sends this change.
      setBiometricsEnabled: () => undefined,
    }),
    [dispatch],
  );

  const setValue = useCallback(
    (update: SecurityUpdate) => applySecurityUpdate(effects, update),
    [effects],
  );

  const requestAppLock = useCallback(
    (action: AppLockAction) =>
      dispatch(
        openModal(action === "remove" ? "MODAL_DISABLE_PASSWORD" : "MODAL_PASSWORD", undefined),
      ),
    [dispatch],
  );

  const setPassword = useCallback(
    async (password: string) => {
      await setEncryptionKey(password);
      dispatch(setHasPassword(true));
    },
    [dispatch],
  );

  const removePassword = useCallback(
    async (currentPassword: string): Promise<RemovePasswordResult> => {
      if (!(await isEncryptionKeyCorrect(currentPassword))) return "incorrectPassword";
      await removeEncryptionKey(currentPassword);
      dispatch(setHasPassword(false));
      return "removed";
    },
    [dispatch],
  );

  const isPasswordCorrect = useCallback((password: string) => isEncryptionKeyCorrect(password), []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    await setEncryptionKey(newPassword, currentPassword);
  }, []);

  return useMemo(
    () => ({
      values,
      setValue,
      requestAppLock,
      setPassword,
      removePassword,
      isPasswordCorrect,
      changePassword,
    }),
    [
      values,
      setValue,
      requestAppLock,
      setPassword,
      removePassword,
      isPasswordCorrect,
      changePassword,
    ],
  );
}
