import { useCallback, useEffect, useState } from "react";
import { from } from "rxjs";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import { useAvailableLanguagesForDevice } from "@ledgerhq/live-common/manager/useAvailableLanguagesForDevice";
import { idsToLanguage, type DeviceInfo, type Language } from "@ledgerhq/types-live";
import { useSelector } from "LLD/hooks/redux";
import { Languages } from "~/config/languages";
import { languageSelector } from "~/renderer/reducers/settings";

const LANGUAGE_CHECK_TIMEOUT_MS = 10_000;

export type DeviceLanguageOffer = Readonly<{
  device: Device;
  language: Language;
  onClose: () => void;
}>;

type DeviceLanguageStep = Readonly<{
  isPending: boolean;
  offer: DeviceLanguageOffer | null;
}>;

/** Offers the app language to the device once. The step is skipped when the check fails. */
export function useDeviceLanguageStep(device: Device | undefined): DeviceLanguageStep {
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo>();
  const [isDone, setIsDone] = useState(false);
  const finish = useCallback(() => setIsDone(true), []);
  const { availableLanguages, loaded } = useAvailableLanguagesForDevice(deviceInfo);
  const language = Languages[useSelector(languageSelector)].deviceSupport?.label;

  const deviceId = device?.deviceId;
  const isPending = deviceId !== undefined && !isDone;
  const isChecking = isPending && !loaded;

  useEffect(() => {
    if (!isChecking) return;
    const read = withDevice(deviceId)(transport => from(getDeviceInfo(transport))).subscribe({
      next: setDeviceInfo,
      error: finish,
    });
    const timer = setTimeout(finish, LANGUAGE_CHECK_TIMEOUT_MS);
    return () => {
      read.unsubscribe();
      clearTimeout(timer);
    };
  }, [deviceId, finish, isChecking]);

  const deviceLanguageId = deviceInfo?.languageId;
  const canOffer =
    loaded &&
    language !== undefined &&
    availableLanguages.includes(language) &&
    deviceLanguageId !== undefined &&
    idsToLanguage[deviceLanguageId] !== language;

  useEffect(() => {
    if (loaded && !canOffer) finish();
  }, [canOffer, finish, loaded]);

  const offer =
    device && isPending && canOffer && language ? { device, language, onClose: finish } : null;

  return { isPending, offer };
}
