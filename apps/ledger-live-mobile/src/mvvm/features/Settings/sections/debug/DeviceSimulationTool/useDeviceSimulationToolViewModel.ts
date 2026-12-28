import { useCallback, useMemo } from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { useSelector, useDispatch } from "~/context/hooks";
import { useTranslation } from "~/context/Locale";
import { unsafe_setKnownDeviceModelIds } from "~/actions/settings";
import { knownDeviceModelIdsSelector } from "~/reducers/settings";
import { QA_DEVICE_MODELS, QA_DEVICE_MODEL_RESET_PAYLOAD } from "./qaDeviceModels";
import { formatCurrentHistoryDisplay } from "./deviceSimulationLabels";

export function useDeviceSimulationToolViewModel() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const knownDeviceModelIds = useSelector(knownDeviceModelIdsSelector);

  const toggleDevice = useCallback(
    (modelId: DeviceModelId, seen: boolean) => {
      dispatch(unsafe_setKnownDeviceModelIds({ [modelId]: seen }));
    },
    [dispatch],
  );

  const resetDevices = useCallback(() => {
    dispatch(unsafe_setKnownDeviceModelIds(QA_DEVICE_MODEL_RESET_PAYLOAD));
  }, [dispatch]);

  const currentHistoryLabels = useMemo(
    () =>
      QA_DEVICE_MODELS.filter(model => knownDeviceModelIds[model.id]).map(model => model.labelKey),
    [knownDeviceModelIds],
  );

  const isResetEnabled = QA_DEVICE_MODELS.some(model => knownDeviceModelIds[model.id]);

  const devices = QA_DEVICE_MODELS.map(model => ({
    id: model.id,
    title: t(`settings.debug.deviceSimulationDevTool.devices.${model.labelKey}`),
    isSeen: Boolean(knownDeviceModelIds[model.id]),
  }));

  return {
    description: t("settings.debug.deviceSimulationDevTool.description"),
    currentHistory: t("settings.debug.deviceSimulationDevTool.currentHistory", {
      devices: formatCurrentHistoryDisplay(t, currentHistoryLabels),
    }),
    resetWarning: t("settings.debug.deviceSimulationDevTool.resetWarning"),
    deviceDescription: t("settings.debug.deviceSimulationDevTool.deviceDesc"),
    resetLabel: t("settings.debug.deviceSimulationDevTool.reset"),
    devices,
    isResetEnabled,
    toggleDevice,
    resetDevices,
  };
}

export type DeviceSimulationToolViewProps = ReturnType<typeof useDeviceSimulationToolViewModel>;
