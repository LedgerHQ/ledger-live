import { useCallback } from "react";
import { RestoreStatus } from "@domain/entity-device-os-update";
import { useTranslation } from "@shared/i18n";
import { OsUpdateButton } from "../../analytics/analyticsTypes";
import { useOsUpdateTracking } from "../../hooks/OsUpdateTrackingProvider";

export type UpdatesAppliedScreenProps = Readonly<
  {
    productName: string;
    /** `undefined` when there was nothing to reinstall. */
    restoreStatus: RestoreStatus | undefined;
    onClose: () => void;
  } & ({ isRestoreOnly: false; osVersion: string } | { isRestoreOnly: true })
>;

function getRestoreBannerKey(restoreStatus: RestoreStatus | undefined) {
  switch (restoreStatus) {
    case RestoreStatus.partial:
      return "osUpdates.restoreResult.partial";
    case RestoreStatus.outOfMemory:
      return "osUpdates.restoreResult.outOfMemory";
    case RestoreStatus.full:
    case undefined:
      return undefined;
    default: {
      const unhandled: never = restoreStatus;
      return unhandled;
    }
  }
}

export function useUpdatesAppliedScreenViewModel(props: UpdatesAppliedScreenProps) {
  const { restoreStatus, onClose } = props;
  const { t } = useTranslation();
  const { trackClick } = useOsUpdateTracking();
  const onPressFinish = useCallback(() => {
    trackClick(OsUpdateButton.FINISH);
    onClose();
  }, [trackClick, onClose]);
  const bannerKey = getRestoreBannerKey(restoreStatus);

  return {
    ...props,
    restoreBannerDescription: bannerKey ? t(bannerKey) : undefined,
    onPressFinish,
  };
}

export type UpdatesAppliedScreenViewProps = ReturnType<typeof useUpdatesAppliedScreenViewModel>;
