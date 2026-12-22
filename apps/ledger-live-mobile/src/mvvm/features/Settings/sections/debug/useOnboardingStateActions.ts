import { useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "~/context/hooks";
import {
  completeOnboarding,
  setHasBeenRedirectedToPostOnboarding,
  setHasBeenUpsoldProtect,
  setHasOrderedNano,
  setIsReborn,
  setOnboardingHasDevice,
  forceSetReadOnlyMode,
} from "~/actions/settings";
import { reboot } from "~/actions/appstate";
import { removeKnownBleDevices } from "~/actions/ble";
import { bleDevicesSelector } from "~/reducers/ble";
import { knownDevicesSelector, removeKnownDevices } from "~/reducers/knownDevices";
import { useAcceptGeneralTerms, useUnacceptGeneralTerms } from "~/logic/terms";

export type OnboardingStateActions = Readonly<{
  resetOnboardingState: () => void;
  skipOnboarding: () => void;
}>;

export function useOnboardingStateActions(): OnboardingStateActions {
  const dispatch = useDispatch();
  const knownBleDevices = useSelector(bleDevicesSelector);
  const knownDevices = useSelector(knownDevicesSelector);
  const acceptGeneralTerms = useAcceptGeneralTerms();
  const unacceptGeneralTerms = useUnacceptGeneralTerms();

  const rebootOnNextFrame = useCallback(() => {
    requestAnimationFrame(() => {
      dispatch(reboot());
    });
  }, [dispatch]);

  const resetOnboardingState = useCallback(() => {
    dispatch(forceSetReadOnlyMode(true));
    dispatch(setHasOrderedNano(false));
    dispatch(completeOnboarding(false));
    dispatch(removeKnownBleDevices(knownBleDevices.map(d => d.id)));
    dispatch(removeKnownDevices(knownDevices.map(d => d.id)));
    dispatch(setHasBeenUpsoldProtect(false));
    dispatch(setHasBeenRedirectedToPostOnboarding(false));
    dispatch(setIsReborn(null));
    dispatch(setOnboardingHasDevice(null));
    unacceptGeneralTerms();
    rebootOnNextFrame();
  }, [dispatch, knownBleDevices, knownDevices, unacceptGeneralTerms, rebootOnNextFrame]);

  const skipOnboarding = useCallback(() => {
    dispatch(forceSetReadOnlyMode(false));
    dispatch(setHasOrderedNano(false));
    dispatch(completeOnboarding(true));
    acceptGeneralTerms();
    rebootOnNextFrame();
  }, [dispatch, acceptGeneralTerms, rebootOnNextFrame]);

  return useMemo(
    () => ({ resetOnboardingState, skipOnboarding }),
    [resetOnboardingState, skipOnboarding],
  );
}
