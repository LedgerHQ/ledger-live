import { useCallback, useEffect, useState } from "react";
import { catchError, from, map, of, switchMap, timeout } from "rxjs";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import manager from "@ledgerhq/live-common/manager/index";
import { idsToLanguage, type Language } from "@ledgerhq/types-live";
import { useSelector } from "LLD/hooks/redux";
import { Languages } from "~/config/languages";
import { languageSelector } from "~/renderer/reducers/settings";

const LANGUAGE_CHECK_TIMEOUT_MS = 10_000;

export type DeviceLanguageOffer = Readonly<{
  device: Device;
  language: Language;
  onInstallStarted: () => void;
  onClose: () => void;
}>;

type DeviceLanguageStep = Readonly<{
  isPending: boolean;
  offer: DeviceLanguageOffer | null;
}>;

type Phase = "checking" | "offering" | "installing" | "done";

function canInstallLanguage(deviceId: string, language: Language) {
  return withDevice(deviceId)(transport => from(getDeviceInfo(transport))).pipe(
    switchMap(deviceInfo => {
      const { languageId } = deviceInfo;
      if (languageId === undefined || idsToLanguage[languageId] === language) return of(false);
      return from(manager.getAvailableLanguagesDevice(deviceInfo)).pipe(
        map(languages => languages.includes(language)),
      );
    }),
    timeout({ first: LANGUAGE_CHECK_TIMEOUT_MS }),
    catchError(() => of(false)),
  );
}

/** Offers the app language to the device once per run. The step is skipped when the check fails. */
export function useDeviceLanguageStep(
  device: Device | undefined,
  run: unknown,
): DeviceLanguageStep {
  const [progress, setProgress] = useState<{ run: unknown; phase: Phase }>({
    run,
    phase: "checking",
  });
  const phase = progress.run === run ? progress.phase : "checking";
  const setPhase = useCallback((next: Phase) => setProgress({ run, phase: next }), [run]);
  const language = Languages[useSelector(languageSelector)].deviceSupport?.label;
  const deviceId = device?.deviceId;

  useEffect(() => {
    if (phase !== "checking" || deviceId === undefined || !language) return;
    const check = canInstallLanguage(deviceId, language).subscribe(canInstall =>
      setPhase(canInstall ? "offering" : "done"),
    );
    return () => check.unsubscribe();
  }, [deviceId, language, phase, setPhase]);

  const lostDuringInstall = phase === "installing" && deviceId === undefined;
  useEffect(() => {
    if (lostDuringInstall) setPhase("done");
  }, [lostDuringInstall, setPhase]);

  const onInstallStarted = useCallback(() => setPhase("installing"), [setPhase]);
  const onClose = useCallback(() => setPhase("done"), [setPhase]);

  if (!device || !language || phase === "done") return { isPending: false, offer: null };
  if (phase === "checking") return { isPending: true, offer: null };
  return { isPending: true, offer: { device, language, onInstallStarted, onClose } };
}
