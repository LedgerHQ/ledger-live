import { useCallback, useState } from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { useFeature } from "@features/platform-feature-flags";
import { useTranslation } from "~/context/Locale";

const KNOWN_BAD_APPS = ["Puerto", "Bitcoin", "Ethereum", "Ripple"];

const POSSIBLE_DEVICES = [
  { id: DeviceModelId.stax, name: DeviceModelId.stax },
  { id: DeviceModelId.nanoX, name: DeviceModelId.nanoX },
];

export function useInstallSetOfAppsToolViewModel() {
  const feature = useFeature("deviceInitialApps");
  const { t } = useTranslation();
  const [isCompleted, setIsCompleted] = useState(false);
  const [override, setOverride] = useState(true);
  const [nonce, setNonce] = useState(0);
  const [device, setDevice] = useState<Device | null>(null);
  const [selectedLastSeenDevice, setSelectedLastSeenDevice] = useState(DeviceModelId.stax);
  const [restoreMode, setRestoreMode] = useState(false);

  const onReset = useCallback(() => {
    setNonce(value => value + 1);
  }, []);

  const onOverrideDependencies = useCallback(() => {
    setOverride(value => !value);
  }, []);

  const onComplete = useCallback(() => {
    setIsCompleted(true);
  }, []);

  const formatEstimatedTime = (estimatedTime: number) =>
    t("installSetOfApps.landing.estimatedTime", {
      minutes: estimatedTime / 60,
    });

  return {
    isFeatureEnabled: Boolean(feature?.enabled),
    apps: override ? KNOWN_BAD_APPS : feature?.params?.apps || [],
    isOverride: override,
    isCompleted,
    nonce,
    device,
    restoreMode,
    selectedLastSeenDevice,
    possibleDevices: POSSIBLE_DEVICES,
    formatEstimatedTime,
    onSelectDevice: setDevice,
    onOverrideDependencies,
    onComplete,
    onReset,
    setRestoreMode,
    setSelectedLastSeenDevice,
  };
}

export type InstallSetOfAppsToolViewProps = ReturnType<typeof useInstallSetOfAppsToolViewModel>;
