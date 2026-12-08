import { useCallback, useContext, useRef, useState } from "react";
import { UNSAFE_NavigationContext, useNavigate } from "react-router";
import { firstValueFrom, from } from "rxjs";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import type { Result } from "@ledgerhq/live-common/hw/actions/manager";
import { isDeviceNotOnboardedError } from "~/renderer/components/DeviceAction/utils";
import { context as drawerContext } from "~/renderer/drawers/Provider";
import { useConnectManagerAction } from "~/renderer/hooks/useConnectAppAction";
import { hasPreviousScreen } from "../../utils/hasPreviousScreen";
import { NANO_ONBOARDING_ROUTE } from "../../utils/routes";

export function useFirmwareRecoveryViewModel() {
  const action = useConnectManagerAction();
  const navigate = useNavigate();
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const { setDrawer } = useContext(drawerContext);
  const [recovery, setRecovery] = useState<Result | null>(null);
  const [connectionKey, setConnectionKey] = useState(0);
  const [firmwareError, setFirmwareError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const hasReturnedRef = useRef(false);

  const returnToFunnel = useCallback(() => {
    if (hasReturnedRef.current) return;
    hasReturnedRef.current = true;
    setDrawer();
    if (hasPreviousScreen(navigator)) navigate(-1);
    else navigate(NANO_ONBOARDING_ROUTE);
  }, [navigate, navigator, setDrawer]);

  const restartConnection = useCallback(() => setConnectionKey(previous => previous + 1), []);

  const onResult = useCallback(
    (connected: Result) => {
      if (connected.deviceInfo.isOSU) {
        setRecovery(connected);
        return;
      }
      firstValueFrom(
        withDevice(connected.device.deviceId)(transport => from(getDeviceInfo(transport))),
      ).then(freshInfo => {
        if (freshInfo.isOSU) setRecovery({ ...connected, deviceInfo: freshInfo });
        else if (freshInfo.isBootloader) restartConnection();
        else returnToFunnel();
      }, restartConnection);
    },
    [restartConnection, returnToFunnel],
  );

  const onError = useCallback(
    (error: Error) => {
      if (isDeviceNotOnboardedError(error)) returnToFunnel();
    },
    [returnToFunnel],
  );

  const onRetryFirmware = useCallback(() => {
    setFirmwareError(null);
    setAttempt(previous => previous + 1);
  }, []);

  return {
    action,
    firmwareError,
    attempt,
    onFirmwareError: setFirmwareError,
    onRetryFirmware,
    recovery,
    connectionKey,
    onResult,
    onRecoveryEnd: returnToFunnel,
    onError,
  };
}
