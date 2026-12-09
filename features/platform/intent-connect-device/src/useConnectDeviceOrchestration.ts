import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createIntent, type DeviceConnectionParams } from "@features/platform-device-intent";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import { connectDeviceIntentPlatformDefinition } from "./connectDeviceIntentPlatformDefinition";
import type { ConnectDeviceIntent, ConnectDeviceIntentResult } from "./types";

export type ConnectDeviceOrchestrationAppRequest = Readonly<{
  appName: string;
  allowNonOnboardedDevice: boolean;
  requireSecureConnection?: boolean;
}>;

export type ConnectDeviceOrchestrationRequest = Readonly<{
  appName?: string;
  acceptedDeviceModelIds?: readonly DeviceModelId[];
  allowNonOnboardedDevice?: boolean;
  requireSecureConnection?: boolean;
  onSuccess: (result: ConnectDeviceIntentResult) => void;
  onCancel: () => void;
}>;

export type UseConnectDeviceOrchestrationParams<InitInput> = Readonly<{
  request: ConnectDeviceOrchestrationRequest;
  isOpen: boolean;
  buildDeviceInitializationInput: (params: {
    appRequest: ConnectDeviceOrchestrationAppRequest;
  }) => Promise<InitInput>;
  onClose: () => void;
  onDismissed: () => void;
}>;

export type ConnectDeviceOrchestration<InitInput> = Readonly<{
  deviceConnectionParams: DeviceConnectionParams;
  deviceInitializationInput: InitInput | null;
  intent: ConnectDeviceIntent;
  onIntentJobComplete: () => void;
  onUserCancel: () => void;
}>;

export function useConnectDeviceOrchestration<InitInput>({
  request,
  isOpen,
  buildDeviceInitializationInput,
  onClose,
  onDismissed,
}: UseConnectDeviceOrchestrationParams<InitInput>): ConnectDeviceOrchestration<InitInput> {
  const {
    appName,
    acceptedDeviceModelIds,
    allowNonOnboardedDevice,
    requireSecureConnection,
    onSuccess,
    onCancel,
  } = request;

  const initKey = `${appName ?? ""}|${allowNonOnboardedDevice ?? true}|${requireSecureConnection ?? false}`;
  const [initState, setInitState] = useState<{ key: string; input: InitInput } | null>(null);
  const [hasMountedExecutor, setHasMountedExecutor] = useState(false);
  const isSettledRef = useRef(false);

  const callbacksRef = useRef({
    onSuccess,
    onCancel,
    onClose,
    onDismissed,
    buildDeviceInitializationInput,
  });

  const [{ intent, readResult, resetResult }] = useState(() => {
    let lastResult: ConnectDeviceIntentResult | null = null;
    return {
      intent: createIntent(connectDeviceIntentPlatformDefinition, undefined, {
        onResult: result => {
          lastResult = result;
        },
      }),
      readResult: () => lastResult,
      resetResult: () => {
        lastResult = null;
      },
    };
  });

  useLayoutEffect(() => {
    callbacksRef.current = {
      onSuccess,
      onCancel,
      onClose,
      onDismissed,
      buildDeviceInitializationInput,
    };
  });

  const resolvedInput = initState?.key === initKey ? initState.input : null;

  if (isOpen && resolvedInput !== null && !hasMountedExecutor) {
    setHasMountedExecutor(true);
  }

  useEffect(() => {
    if (!isOpen && !hasMountedExecutor) {
      callbacksRef.current.onDismissed();
    }
  }, [isOpen, hasMountedExecutor]);

  useEffect(() => {
    let cancelled = false;
    isSettledRef.current = false;
    resetResult();

    callbacksRef.current
      .buildDeviceInitializationInput({
        appRequest: {
          appName: appName || "BOLOS",
          allowNonOnboardedDevice: allowNonOnboardedDevice ?? true,
          requireSecureConnection,
        },
      })
      .then(input => {
        if (cancelled) return;
        setInitState({ key: initKey, input });
      })
      .catch(() => {
        if (cancelled || isSettledRef.current) return;
        isSettledRef.current = true;
        callbacksRef.current.onCancel();
        callbacksRef.current.onClose();
      });

    return () => {
      cancelled = true;
    };
  }, [appName, allowNonOnboardedDevice, requireSecureConnection, initKey, resetResult]);

  const deviceConnectionParams = useMemo<DeviceConnectionParams>(() => {
    if (!acceptedDeviceModelIds || acceptedDeviceModelIds.length === 0) {
      return { acceptedDeviceModelIds: [] };
    }
    return { acceptedDeviceModelIds: Array.from(new Set(acceptedDeviceModelIds)) };
  }, [acceptedDeviceModelIds]);

  const onUserCancel = useCallback(() => {
    if (isSettledRef.current) return;
    isSettledRef.current = true;
    callbacksRef.current.onCancel();
    callbacksRef.current.onClose();
  }, []);

  const onIntentJobComplete = useCallback(() => {
    if (isSettledRef.current) return;
    isSettledRef.current = true;
    const result = readResult();
    if (result) {
      callbacksRef.current.onSuccess(result);
    } else {
      callbacksRef.current.onCancel();
    }
    callbacksRef.current.onClose();
  }, [readResult]);

  return {
    deviceConnectionParams,
    deviceInitializationInput: hasMountedExecutor || isOpen ? resolvedInput : null,
    intent,
    onIntentJobComplete,
    onUserCancel,
  };
}
