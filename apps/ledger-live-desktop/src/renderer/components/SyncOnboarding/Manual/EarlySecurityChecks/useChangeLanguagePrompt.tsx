import { Device } from "@ledgerhq/live-common/hw/actions/types";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import { useAvailableLanguagesForDevice } from "@ledgerhq/live-common/manager/useAvailableLanguagesForDevice";
import { DeviceModelInfo, idsToLanguage } from "@ledgerhq/types-live";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "LLD/hooks/redux";
import { from } from "rxjs";
import { Language, Languages } from "~/config/languages";
import { CONNECTION_TYPES } from "~/renderer/analytics/hooks/variables";
import { setDrawer } from "~/renderer/drawers/Provider";
import { languageSelector } from "~/renderer/reducers/settings";
import ChangeDeviceLanguagePromptDrawer from "~/renderer/screens/settings/sections/General/ChangeDeviceLanguagePromptDrawer";

const LANGUAGE_CHECK_TIMEOUT_MS = 10_000;

export type ChangeLanguageDialogProps = {
  device: Device;
  deviceModelInfo: DeviceModelInfo;
  currentLanguage: Language;
  analyticsContext: string;
  analyticsPayload: {
    deviceType: string | undefined;
    connectionType: CONNECTION_TYPES;
  };
  onClose: () => void;
};

type UseChangeLanguagePromptParams = {
  device: Device | undefined;
  onDone?: () => void;
  presentation?: "drawer" | "dialog";
};

export const useChangeLanguagePrompt = ({
  device,
  onDone,
  presentation = "drawer",
}: UseChangeLanguagePromptParams) => {
  const [deviceModelInfo, setDeviceModelInfo] = useState<DeviceModelInfo>();
  const [isDone, setIsDone] = useState(false);
  const finish = useCallback(() => setIsDone(true), []);
  const hasOnDone = onDone !== undefined;

  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (isDone) onDoneRef.current?.();
  }, [isDone]);

  useEffect(() => {
    if (!device || deviceModelInfo || isDone) return;
    const read = withDevice(device.deviceId)(transport => from(getDeviceInfo(transport))).subscribe(
      {
        next: deviceInfo => setDeviceModelInfo({ deviceInfo, modelId: device.modelId, apps: [] }),
        error: () => {
          if (hasOnDone) finish();
        },
      },
    );
    return () => read.unsubscribe();
  }, [device, deviceModelInfo, finish, hasOnDone, isDone]);

  const currentLanguage = useSelector(languageSelector);
  const { availableLanguages, loaded } = useAvailableLanguagesForDevice(
    deviceModelInfo?.deviceInfo,
  );

  const offer = useMemo(():
    | Omit<ChangeLanguageDialogProps, "device" | "onClose">
    | null
    | undefined => {
    if (!loaded || !deviceModelInfo) return undefined;
    const deviceLanguageId = deviceModelInfo.deviceInfo.languageId;
    const appDeviceLanguage = Languages[currentLanguage].deviceSupport?.label;
    const canOffer =
      appDeviceLanguage !== undefined &&
      availableLanguages.includes(appDeviceLanguage) &&
      deviceLanguageId !== undefined &&
      idsToLanguage[deviceLanguageId] !== appDeviceLanguage;
    if (!canOffer) return null;
    return {
      deviceModelInfo,
      currentLanguage,
      analyticsContext: "Page SyncOnboarding",
      analyticsPayload: {
        deviceType: device?.modelId,
        connectionType: device?.wired ? CONNECTION_TYPES.USB : CONNECTION_TYPES.BLE,
      },
    };
  }, [availableLanguages, currentLanguage, device, deviceModelInfo, loaded]);

  const isChecking = hasOnDone && !isDone && offer === undefined;
  const deviceId = device?.deviceId;
  const checkStarted = useRef(false);
  useEffect(() => {
    if (!isChecking) return;
    if (deviceId === undefined) {
      if (checkStarted.current) finish();
      return;
    }
    checkStarted.current = true;
    const timer = setTimeout(finish, LANGUAGE_CHECK_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [deviceId, finish, isChecking]);

  useEffect(() => {
    if (offer === undefined || isDone) return;
    if (offer === null) {
      if (hasOnDone) finish();
      return;
    }
    if (presentation !== "drawer") return;
    // Without onDone, the default close keeps the old behaviour: the prompt can come back.
    setDrawer(
      ChangeDeviceLanguagePromptDrawer,
      { ...offer, onClose: finish },
      hasOnDone
        ? {
            onRequestClose: () => {
              setDrawer(undefined);
              finish();
            },
          }
        : {},
    );
  }, [finish, hasOnDone, isDone, offer, presentation]);

  const languageDialog =
    presentation === "dialog" && device && !isDone && offer
      ? { ...offer, device, onClose: finish }
      : null;

  return { languageDialog };
};
