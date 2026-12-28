import { useCallback, useContext } from "react";
import { useNavigate } from "react-router";
import { urls } from "~/config/urls";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";
import { CloseDeviceIntentExecutorContext } from "../CloseDeviceIntentExecutorContext";

const MANAGER_ROUTE = "/manager";
const ONBOARDING_ROUTE = "/onboarding/select-device";
const EXPERIMENTAL_SETTINGS_ROUTE = "/settings/experimental";

export function useInitializerActions() {
  const closeDeviceIntentExecutor = useContext(CloseDeviceIntentExecutorContext);
  const navigate = useNavigate();
  const contactSupportUrl = useLocalizedUrl(urls.contactSupport);

  const navigateAndClose = useCallback(
    (to: string) => {
      navigate(to);
      closeDeviceIntentExecutor?.();
    },
    [navigate, closeDeviceIntentExecutor],
  );

  const openMyLedger = useCallback(
    (searchQuery?: string) => {
      navigateAndClose(
        searchQuery ? `${MANAGER_ROUTE}?q=${encodeURIComponent(searchQuery)}` : MANAGER_ROUTE,
      );
    },
    [navigateAndClose],
  );

  const openMyLedgerFirmwareUpdate = useCallback(() => {
    navigateAndClose(`${MANAGER_ROUTE}?firmwareUpdate=true`);
  }, [navigateAndClose]);

  const openOnboarding = useCallback(() => {
    navigateAndClose(ONBOARDING_ROUTE);
  }, [navigateAndClose]);

  const openSupport = useCallback(() => {
    openURL(contactSupportUrl);
  }, [contactSupportUrl]);

  const openExperimentalSettings = useCallback(() => {
    navigateAndClose(EXPERIMENTAL_SETTINGS_ROUTE);
  }, [navigateAndClose]);

  return {
    openMyLedger,
    openMyLedgerFirmwareUpdate,
    openOnboarding,
    openSupport,
    openExperimentalSettings,
  };
}
