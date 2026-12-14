import React, { useCallback, useMemo } from "react";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import { useDeviceManagementKit } from "@ledgerhq/live-dmk-desktop";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type { OsUpdatePorts } from "@features/flow-device-os-update";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { lastSeenDeviceSelector } from "~/renderer/reducers/settings";
import { useSelector } from "LLD/hooks/redux";
import { deviceBackupStorage } from "../storage/deviceBackupStorage";
import { getOsUpdateDeviceModel } from "./osUpdateDevice";
import { keepScreenAwake } from "./keepScreenAwake";
import { ReleaseNotes } from "./ReleaseNotes";

const OPEN_URL_EVENT = "OsUpdateOpenUrl";

const openUrl = (url: string) => openURL(url, OPEN_URL_EVENT);

const renderReleaseNotes = (markdown: string) => <ReleaseNotes markdown={markdown} />;

/** Desktop implementation of the OS update flow ports. */
export function useOsUpdatePortsAdapter(): OsUpdatePorts {
  const dmk = useDeviceManagementKit();
  const lastSeenDevice = useSelector(lastSeenDeviceSelector);
  const supportUrl = useLocalizedUrl(urls.contactSupport);

  const getLastSeenOsVersion = useCallback(
    (modelId: DeviceModelId) =>
      lastSeenDevice?.modelId === dmkToLedgerDeviceIdMap[modelId]
        ? lastSeenDevice.deviceInfo.version
        : undefined,
    [lastSeenDevice],
  );
  const openSupport = useCallback(() => openUrl(supportUrl), [supportUrl]);

  return useMemo(
    () => ({
      dmk,
      backupStorage: deviceBackupStorage,
      getDeviceModel: getOsUpdateDeviceModel,
      getLastSeenOsVersion,
      keepScreenAwake,
      openUrl,
      openSupport,
      renderReleaseNotes,
    }),
    [dmk, getLastSeenOsVersion, openSupport],
  );
}
