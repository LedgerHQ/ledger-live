import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createIntent, type DeviceConnectionParams } from "@features/platform-device-intent";
import type { DeviceModelId as DMKDeviceModelId } from "@ledgerhq/device-management-kit";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import {
  buildDeviceInitializationInput,
  type InitializationInput,
  type SourceFlow,
} from "LLM/components/DeviceIntentExecutor";
import { connectDeviceIntentLWMDefinition } from "../../intents/connectDeviceIntent/intentLWMDefinition";
import type { DeviceConnectDrawerProps } from "./types";

const SOURCE_FLOW: SourceFlow = "wallet_api";

export function useDeviceConnectDrawerViewModel({
  request,
  isOpen,
  onClose,
  onDismissed,
}: DeviceConnectDrawerProps) {
  const {
    appName,
    devices,
    allowNonOnboardedDevice,
    requireSecureConnection,
    manifestId,
    manifestName,
    onSuccess,
    onCancel,
  } = request;

  const [deviceInitializationInput, setDeviceInitializationInput] =
    useState<InitializationInput | null>(null);
  const [hasMountedExecutor, setHasMountedExecutor] = useState(false);
  const isSettledRef = useRef(false);
  const resultRef = useRef<AppResult | null>(null);

  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onDismissedRef = useRef(onDismissed);
  onDismissedRef.current = onDismissed;

  if (isOpen && deviceInitializationInput !== null && !hasMountedExecutor) {
    setHasMountedExecutor(true);
  }

  useEffect(() => {
    if (!isOpen && !hasMountedExecutor) {
      onDismissedRef.current();
    }
  }, [isOpen, hasMountedExecutor]);

  useEffect(() => {
    let cancelled = false;
    isSettledRef.current = false;
    resultRef.current = null;
    setDeviceInitializationInput(null);

    buildDeviceInitializationInput({
      appRequest: {
        appName: appName || "BOLOS",
        allowNonOnboardedDevice: allowNonOnboardedDevice ?? true,
        requireSecureConnection,
      },
      flow: FlowName.unknown,
    })
      .then(input => {
        if (cancelled) return;
        setDeviceInitializationInput(input);
      })
      .catch(() => {
        if (cancelled || isSettledRef.current) return;
        isSettledRef.current = true;
        onCancelRef.current();
        onCloseRef.current();
      });

    return () => {
      cancelled = true;
    };
  }, [appName, allowNonOnboardedDevice, requireSecureConnection]);

  const deviceConnectionParams = useMemo<DeviceConnectionParams>(() => {
    if (!devices || devices.length === 0) {
      return { acceptedDeviceModelIds: [] };
    }
    const acceptedDeviceModelIds = Array.from(
      new Set(
        devices
          .map(
            deviceModelId =>
              ledgerToDmkDeviceIdMap[deviceModelId as keyof typeof ledgerToDmkDeviceIdMap],
          )
          .filter((modelId): modelId is DMKDeviceModelId => modelId !== undefined),
      ),
    );
    return { acceptedDeviceModelIds };
  }, [devices]);

  const onResult = useCallback((result: AppResult) => {
    resultRef.current = result;
  }, []);

  const intent = useMemo(
    () =>
      createIntent(connectDeviceIntentLWMDefinition, undefined, {
        onResult,
      }),
    [onResult],
  );

  const onUserCancel = useCallback(() => {
    if (isSettledRef.current) return;
    isSettledRef.current = true;
    onCancelRef.current();
    onCloseRef.current();
  }, []);

  const onIntentJobComplete = useCallback(() => {
    if (isSettledRef.current) return;
    isSettledRef.current = true;
    if (resultRef.current) {
      onSuccessRef.current(resultRef.current);
    } else {
      onCancelRef.current();
    }
    onCloseRef.current();
  }, []);

  const analyticsProperties = useMemo(
    () => ({ manifestId, manifestName }),
    [manifestId, manifestName],
  );

  return {
    sourceFlow: SOURCE_FLOW,
    analyticsProperties,
    deviceConnectionParams,
    deviceInitializationInput: hasMountedExecutor || isOpen ? deviceInitializationInput : null,
    intent,
    onUserCancel,
    onIntentJobComplete,
  };
}
