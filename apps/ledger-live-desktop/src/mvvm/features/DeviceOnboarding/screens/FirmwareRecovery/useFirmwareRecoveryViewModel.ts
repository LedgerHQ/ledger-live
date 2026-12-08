import { useCallback, useContext, useEffect, useState } from "react";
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

  const returnToFunnel = useCallback(() => {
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

  return {
    action,
    recovery: isRecovering ? result : null,
    onResult: setResult,
    onRecoveryEnd: returnToFunnel,
    onError,
  };
}
