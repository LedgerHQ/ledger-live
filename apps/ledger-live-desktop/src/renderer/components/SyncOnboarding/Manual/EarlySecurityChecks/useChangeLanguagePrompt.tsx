import useIsMounted from "@ledgerhq/live-common/hooks/useIsMounted";
import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import { useAvailableLanguagesForDevice } from "@ledgerhq/live-common/manager/useAvailableLanguagesForDevice";
import { DeviceInfo, DeviceModelInfo, idsToLanguage } from "@ledgerhq/types-live";
import isEqual from "lodash/isEqual";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "LLD/hooks/redux";
import { firstValueFrom, from } from "rxjs";
import { Language, Languages } from "~/config/languages";
import { CONNECTION_TYPES } from "~/renderer/analytics/hooks/variables";
import { setDrawer } from "~/renderer/drawers/Provider";
import { languageSelector } from "~/renderer/reducers/settings";
import ChangeDeviceLanguagePromptDrawer from "~/renderer/screens/settings/sections/General/ChangeDeviceLanguagePromptDrawer";

const LANGUAGE_CHECK_TIMEOUT_MS = 10_000;

type ChangeLanguageOffer = {
  deviceModelInfo: DeviceModelInfo;
  currentLanguage: Language;
  analyticsContext: string;
  analyticsPayload: {
    deviceType: string | undefined;
    connectionType: CONNECTION_TYPES;
  };
};

export type ChangeLanguageDialogProps = ChangeLanguageOffer & {
  onClose: () => void;
};

type UseChangeLanguagePromptParams = {
  device: Device | undefined;
  onDone?: () => void;
  presentation?: "drawer" | "dialog";
};

type UseChangeLanguagePromptResult = {
  languageDialog: ChangeLanguageDialogProps | null;
};

export const useChangeLanguagePrompt = ({
  device,
  onDone,
  presentation = "drawer",
}: UseChangeLanguagePromptParams): UseChangeLanguagePromptResult => {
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
    firstValueFrom(withDevice(device.deviceId)(transport => from(getDeviceInfo(transport)))).then(
      (deviceInfo: DeviceInfo) => {
        if (!isMounted()) return;
        if (!isEqual(deviceInfo, deviceModelInfo?.deviceInfo))
          setDeviceModelInfo({ deviceInfo, modelId: device.modelId, apps: [] });
      },
      () => {
        if (isMounted()) finish();
      },
    );
  }, [device, deviceModelInfo?.deviceInfo, finish, isMounted]);

  const currentLanguage = useSelector(languageSelector);

  useEffect(() => {
    if (!deviceModelInfo) refreshDeviceInfo();
  }, [deviceModelInfo, refreshDeviceInfo]);

  const { availableLanguages: availableDeviceLanguages, loaded } = useAvailableLanguagesForDevice(
    deviceModelInfo?.deviceInfo,
  );

  const offer = useMemo((): ChangeLanguageOffer | null | undefined => {
    if (!loaded || !deviceModelInfo?.deviceInfo) return undefined;
    const deviceLanguageId = deviceModelInfo.deviceInfo.languageId;
    const potentialDeviceLanguage = Languages[currentLanguage].deviceSupport?.label;
    const langAvailableOnDevice =
      potentialDeviceLanguage !== undefined &&
      availableDeviceLanguages.includes(potentialDeviceLanguage);
    const offersAppLanguage =
      langAvailableOnDevice &&
      deviceLanguageId !== undefined &&
      idsToLanguage[deviceLanguageId] !== potentialDeviceLanguage;
    if (!offersAppLanguage) return null;
    return {
      deviceModelInfo,
      currentLanguage,
      analyticsContext: "Page SyncOnboarding",
      analyticsPayload: {
        deviceType: device?.modelId,
        connectionType: device?.wired ? CONNECTION_TYPES.USB : CONNECTION_TYPES.BLE,
      },
    };
  }, [availableDeviceLanguages, currentLanguage, device, deviceModelInfo, loaded]);

  const [hasTimedOut, setHasTimedOut] = useState(false);
  const isChecking = offer === undefined;
  const deviceId = device?.deviceId;

  useEffect(() => {
    if (!hasOnDone || !isChecking || !deviceId) return;
    const timer = setTimeout(() => {
      setHasTimedOut(true);
      finish();
    }, LANGUAGE_CHECK_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [deviceId, finish, hasOnDone, isChecking]);

  useEffect(() => {
    if (offer === undefined || isDoneRef.current) return;
    if (offer === null) {
      finish();
      return;
    }
    if (presentation !== "drawer") return;
    setDrawer(
      ChangeDeviceLanguagePromptDrawer,
      { ...offer, onClose: finish },
      {
        onRequestClose: () => {
          setDrawer(undefined);
          finish();
        },
      },
    );
  }, [finish, offer, presentation]);

  const [isDialogClosed, setIsDialogClosed] = useState(false);

  const closeDialog = useCallback(() => {
    setIsDialogClosed(true);
    finish();
  }, [finish]);

  const showsDialog =
    presentation === "dialog" && Boolean(offer) && !isDialogClosed && !hasTimedOut;

  return {
    languageDialog: showsDialog && offer ? { ...offer, onClose: closeDialog } : null,
  };
};
