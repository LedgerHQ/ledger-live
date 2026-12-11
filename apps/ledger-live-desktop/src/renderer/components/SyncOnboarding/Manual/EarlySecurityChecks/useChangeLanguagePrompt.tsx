import useIsMounted from "@ledgerhq/live-common/hooks/useIsMounted";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import { useAvailableLanguagesForDevice } from "@ledgerhq/live-common/manager/useAvailableLanguagesForDevice";
import { DeviceInfo, DeviceModelInfo, idsToLanguage } from "@ledgerhq/types-live";
import isEqual from "lodash/isEqual";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "LLD/hooks/redux";
import { firstValueFrom, from, timeout } from "rxjs";
import { Languages } from "~/config/languages";
import { CONNECTION_TYPES } from "~/renderer/analytics/hooks/variables";
import { setDrawer } from "~/renderer/drawers/Provider";
import { languageSelector } from "~/renderer/reducers/settings";
import ChangeDeviceLanguagePromptDrawer from "~/renderer/screens/settings/sections/General/ChangeDeviceLanguagePromptDrawer";

const DEVICE_INFO_READ_TIMEOUT_MS = 10_000;

type UseChangeLanguagePromptParams = {
  device: Device | undefined;
  onDone?: () => void;
};

export const useChangeLanguagePrompt = ({ device, onDone }: UseChangeLanguagePromptParams) => {
  const [deviceModelInfo, setDeviceModelInfo] = useState<DeviceModelInfo | null | undefined>();

  const isMounted = useIsMounted();

  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);
  const isDoneRef = useRef(false);

  const finish = useCallback(() => {
    if (isDoneRef.current) return;
    isDoneRef.current = true;
    onDoneRef.current?.();
  }, []);

  const hasOnDone = onDone !== undefined;

  const refreshDeviceInfo = useCallback(() => {
    if (!device) return;
    const deviceInfoRead = withDevice(device.deviceId)(transport => from(getDeviceInfo(transport)));
    firstValueFrom(
      hasOnDone ? deviceInfoRead.pipe(timeout(DEVICE_INFO_READ_TIMEOUT_MS)) : deviceInfoRead,
    ).then(
      (deviceInfo: DeviceInfo) => {
        if (!isMounted()) return;
        if (!isEqual(deviceInfo, deviceModelInfo?.deviceInfo))
          setDeviceModelInfo({ deviceInfo, modelId: device.modelId, apps: [] });
      },
      () => {
        if (isMounted()) finish();
      },
    );
  }, [device, deviceModelInfo?.deviceInfo, finish, hasOnDone, isMounted]);

  const currentLanguage = useSelector(languageSelector);

  useEffect(() => {
    if (!deviceModelInfo) refreshDeviceInfo();
  }, [deviceModelInfo, refreshDeviceInfo]);

  const { availableLanguages: availableDeviceLanguages, loaded } = useAvailableLanguagesForDevice(
    deviceModelInfo?.deviceInfo,
  );

  useEffect(() => {
    if (loaded && deviceModelInfo?.deviceInfo && !isDoneRef.current) {
      const deviceLanguageId = deviceModelInfo?.deviceInfo.languageId;
      const potentialDeviceLanguage = Languages[currentLanguage].deviceSupport?.label;
      const langAvailableOnDevice =
        potentialDeviceLanguage !== undefined &&
        availableDeviceLanguages.includes(potentialDeviceLanguage);

      if (
        langAvailableOnDevice &&
        deviceLanguageId !== undefined &&
        idsToLanguage[deviceLanguageId] !== potentialDeviceLanguage
      ) {
        setDrawer(
          ChangeDeviceLanguagePromptDrawer,
          {
            deviceModelInfo,
            currentLanguage,
            analyticsContext: "Page SyncOnboarding",
            onClose: finish,
            analyticsPayload: {
              deviceType: device?.modelId,
              connectionType: device?.wired ? CONNECTION_TYPES.USB : CONNECTION_TYPES.BLE,
            },
          },
          {
            onRequestClose: () => {
              setDrawer(undefined);
              finish();
            },
          },
        );
      } else {
        finish();
      }
    }
  }, [availableDeviceLanguages, deviceModelInfo, loaded, currentLanguage, device, finish]);
};
