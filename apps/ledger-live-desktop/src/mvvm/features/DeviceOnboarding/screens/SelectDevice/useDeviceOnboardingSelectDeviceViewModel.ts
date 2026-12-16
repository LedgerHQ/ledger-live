import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { isUrlSafe } from "@ledgerhq/live-common/wallet-api/CustomDeeplink/isUrlSafe";
import { useFeature } from "@features/platform-feature-flags";
import type {
  DeviceGroup,
  SelectDeviceGroupScreenProps,
} from "@features/flow-device-onboarding/web";
import { urls } from "~/config/urls";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";
import { useCloseDeviceOnboarding } from "../../hooks/useCloseDeviceOnboarding";
import { DEVICE_ONBOARDING_CONNECT_ROUTE, NANO_ONBOARDING_ROUTE } from "../../utils/routes";

export function useDeviceOnboardingSelectDeviceViewModel(): SelectDeviceGroupScreenProps {
  const navigate = useNavigate();
  const { state } = useLocation();
  const onClose = useCloseDeviceOnboarding();
  const usbHelpUrl = useLocalizedUrl(urls.troubleshootingUSB);
  const atom = useFeature("deviceOnboarding")?.params?.atom;
  // Remote Config is not validated: a bad link would make Continue do nothing.
  const atomUrl =
    atom?.enabled === true && typeof atom.url === "string" && isUrlSafe(atom.url) ? atom.url : "";

  const groups = useMemo<DeviceGroup[]>(
    () => (atomUrl ? ["atom", "touchscreen", "nano"] : ["touchscreen", "nano"]),
    [atomUrl],
  );

  const onContinue = useCallback(
    (group: DeviceGroup) => {
      if (group === "nano") {
        navigate(NANO_ONBOARDING_ROUTE, {
          state: { ...state, missingDevice: true },
          replace: true,
        });
      } else {
        openURL(group === "atom" ? atomUrl : usbHelpUrl);
      }
    },
    [navigate, atomUrl, usbHelpUrl, state],
  );

  const onBack = useCallback(() => {
    navigate(DEVICE_ONBOARDING_CONNECT_ROUTE, { replace: true, state });
  }, [navigate, state]);

  return { groups, onContinue, onBack, onClose };
}
