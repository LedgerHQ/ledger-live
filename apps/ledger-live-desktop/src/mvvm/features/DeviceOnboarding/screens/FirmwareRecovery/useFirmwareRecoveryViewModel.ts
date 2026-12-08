import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { UNSAFE_NavigationContext, useNavigate } from "react-router";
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
  const [result, setResult] = useState<Result | null>(null);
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

  const isRecovering = result?.deviceInfo.isOSU === true;

  useEffect(() => {
    if (result && !isRecovering) returnToFunnel();
  }, [isRecovering, result, returnToFunnel]);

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
    recovery: isRecovering ? result : null,
    onResult: setResult,
    onRecoveryEnd: returnToFunnel,
    onError,
  };
}
