import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";
import type {
  DeviceGroup,
  SelectDeviceGroupScreenProps,
} from "@features/flow-device-onboarding/web";
import { urls } from "~/config/urls";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";
import { useCloseDeviceOnboarding } from "../../hooks/useCloseDeviceOnboarding";
import { DEVICE_ONBOARDING_CONNECT_ROUTE, NANO_ONBOARDING_ROUTE } from "../../utils/routes";

const DEVICE_GROUPS: readonly DeviceGroup[] = ["touchscreen", "nano"];

export function useDeviceOnboardingSelectDeviceViewModel(): SelectDeviceGroupScreenProps {
  const navigate = useNavigate();
  const { state } = useLocation();
  const onClose = useCloseDeviceOnboarding();
  const usbHelpUrl = useLocalizedUrl(urls.troubleshootingUSB);

  const onContinue = useCallback(
    (group: DeviceGroup) => {
      if (group === "nano") {
        navigate(NANO_ONBOARDING_ROUTE, {
          state: { ...state, missingDevice: true },
          replace: true,
        });
      } else {
        openURL(usbHelpUrl);
      }
    },
    [navigate, usbHelpUrl, state],
  );

  const onBack = useCallback(() => {
    navigate(DEVICE_ONBOARDING_CONNECT_ROUTE, { replace: true, state });
  }, [navigate, state]);

  return { groups: DEVICE_GROUPS, onContinue, onBack, onClose };
}
