import { useCallback, useContext } from "react";
import { ReactReduxContext } from "react-redux";
import { track } from "@shared/analytics";
import { useLocalizedUrl } from "@shared/linking";
import { urls } from "~/config/urls";
import { files } from "~/renderer/bridge";
import { openURL } from "~/renderer/linking";
import logger from "~/renderer/logger";
import type { CrashScreenProps, CrashScreenViewProps } from "./types";
import { formatErrorDetails } from "./utils/formatErrorDetails";

const onOpenUserDataDirectory = () => {
  track("View user data");
  files.openUserDataDirectory().catch(error => logger.error(error));
};

const onExportLogs = (exportLogs: () => Promise<void>) => {
  track("ExportLogs");
  exportLogs().catch(error => logger.error(error));
};

export function useCrashScreenViewModel({
  error,
  withoutAppData = false,
  children,
}: CrashScreenProps): CrashScreenViewProps {
  const hasStore = Boolean(useContext(ReactReduxContext)?.store);
  const troubleshootingCrashUrl = useLocalizedUrl(urls.troubleshootingCrash);

  const onOpenTroubleshooting = useCallback(
    () => openURL(troubleshootingCrashUrl),
    [troubleshootingCrashUrl],
  );

  return {
    error,
    withoutAppData,
    errorDetails: formatErrorDetails(error),
    appVersion: __APP_VERSION__,
    canReset: hasStore,
    showTroubleshooting: !urls.errors[error?.name],
    onOpenTroubleshooting,
    onOpenUserDataDirectory,
    onExportLogs,
    children,
  };
}
