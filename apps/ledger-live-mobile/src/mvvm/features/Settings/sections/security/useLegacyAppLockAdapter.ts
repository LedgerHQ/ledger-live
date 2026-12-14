import { useMemo } from "react";
import { useLegacyBiometricsRow } from "LLM/features/AppLock/hooks/useLegacyBiometricsRow";
import { useLegacyPasswordToggle } from "LLM/features/AppLock/hooks/useLegacyPasswordToggle";
import { toBiometricKind } from "./biometricKind";
import type { AppLockAdapter } from "./types";
import { useAppLockRequest } from "./useAppLockRequest";

const SECTION_TRACKS_ITS_OWN_PRESS = { tracksPress: false } as const;

/**
 * The App lock of the legacy scheme (flag off, nothing stored). It runs the hooks of the legacy
 * Settings rows: the password and biometrics live in the `privacy` setting, biometrics waits for a
 * password, and the password flows are the legacy ones. The section sends the press events of the
 * tracking plan itself.
 */
export function useLegacyAppLockAdapter(): AppLockAdapter {
  const { isOn: passwordSet, onValueChange: onPasswordChange } = useLegacyPasswordToggle(
    SECTION_TRACKS_ITS_OWN_PRESS,
  );
  const {
    privacy,
    biometricsEnabled,
    onValueChange: onBiometricsChange,
  } = useLegacyBiometricsRow(SECTION_TRACKS_ITS_OWN_PRESS);

  const biometricKind = toBiometricKind(privacy?.biometricsType);

  const requestAppLock = useAppLockRequest(onPasswordChange);

  return useMemo(
    () => ({
      passwordSet,
      biometricKind,
      biometricsEnabled: Boolean(biometricsEnabled),
      biometricsRequirePassword: true,
      requestAppLock,
      setBiometricsEnabled: onBiometricsChange,
    }),
    [passwordSet, biometricKind, biometricsEnabled, requestAppLock, onBiometricsChange],
  );
}
