import { useEffect, useMemo, useRef, useState } from "react";
import type { DeviceConnectionParams } from "@features/platform-device-intent";
import type {
  VerifyAddressIntent,
  VerifyAddressIntentResult,
} from "@features/platform-intent-verify-address";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import { AccountNotFound } from "../errors";
import { prepareVerifyAddress, type PreparedVerifyAddress } from "../logic/prepareVerifyAddress";
import type {
  VerifyAddressAccount,
  VerifyAddressDeviceFlowFailure,
  VerifyAddressExecutorPorts,
  VerifyAddressOutcome,
  VerifyAddressSelection,
  VerifyAddressTracking,
} from "../types";
import { useVerifyAddressSession } from "./useVerifyAddressSession";
import { RECEIVE_FLOW } from "../tracking";

export type UseVerifyAddressExecutorViewModelParams = Readonly<{
  selection: VerifyAddressSelection;
  onExit: (outcome: VerifyAddressOutcome) => void;
  /** Read once, when the verification starts. */
  unsupportedDeviceModelIds?: readonly DeviceModelId[];
}>;

/** What the app's `DeviceIntentExecutor` takes for the verification. */
export type VerifyAddressExecutorViewModel<InitInput> = Readonly<{
  deviceConnectionParams: DeviceConnectionParams;
  deviceInitializationInput: InitInput;
  intent: VerifyAddressIntent<VerifyAddressTracking, VerifyAddressIntentResult>;
  intentComponentExtraProps: VerifyAddressTracking;
  analyticsProperties: VerifyAddressTracking & Readonly<{ flow: typeof RECEIVE_FLOW }>;
  onIntentJobError: (error: unknown) => void;
  onUserCancel: (failure: VerifyAddressDeviceFlowFailure | null) => void;
}>;

/**
 * Prepares the device verification of the selected address. `null` until it can mount; the
 * verification exits through `onExit` when it cannot start.
 */
export function useVerifyAddressExecutorViewModel<
  Account extends VerifyAddressAccount,
  Token extends { ticker: string },
  Options,
  InitInput,
>(
  { selection, onExit, unsupportedDeviceModelIds }: UseVerifyAddressExecutorViewModelParams,
  ports: VerifyAddressExecutorPorts<Account, Token, Options, InitInput>,
): VerifyAddressExecutorViewModel<InitInput> | null {
  const [initialUnsupportedDeviceModelIds] = useState(unsupportedDeviceModelIds);
  const [prepared, setPrepared] = useState<PreparedVerifyAddress<InitInput> | null>(null);
  const portsRef = useRef(ports);
  const { exitEarly, onAttemptStart, onAddressDisplayed, onResult, onJobError, onUserCancel } =
    useVerifyAddressSession({
      assetId: selection.assetId,
      source: selection.source,
      tracking: prepared?.tracking,
      onExit,
    });

  useEffect(() => {
    portsRef.current = ports;
  }, [ports]);

  useEffect(() => {
    const currentPorts = portsRef.current;
    const account = currentPorts.getAccount(selection.accountUUID);
    if (!account) {
      exitEarly("failed", undefined, new AccountNotFound());
      return;
    }

    let unmounted = false;
    prepareVerifyAddress(
      account,
      selection,
      initialUnsupportedDeviceModelIds,
      { onResult, onAttemptStart, onAddressDisplayed },
      currentPorts,
    ).then(
      preparation => {
        if (unmounted) return;
        if (preparation.type === "ready") setPrepared(preparation.prepared);
        else exitEarly(preparation.outcome, preparation.tracking, preparation.error);
      },
      error => {
        if (!unmounted) exitEarly("failed", undefined, error);
      },
    );
    return () => {
      unmounted = true;
    };
  }, [
    selection,
    initialUnsupportedDeviceModelIds,
    exitEarly,
    onAttemptStart,
    onAddressDisplayed,
    onResult,
  ]);

  const preparedTracking = prepared?.tracking;
  // The executor reconnects to the device when these change: kept as long as the tracking is.
  const analyticsProperties = useMemo(
    (): VerifyAddressExecutorViewModel<InitInput>["analyticsProperties"] | undefined =>
      preparedTracking && { ...preparedTracking, flow: RECEIVE_FLOW },
    [preparedTracking],
  );

  if (!prepared || !analyticsProperties) return null;

  return {
    deviceConnectionParams: prepared.deviceConnectionParams,
    deviceInitializationInput: prepared.deviceInitializationInput,
    intent: prepared.intent,
    intentComponentExtraProps: prepared.tracking,
    analyticsProperties,
    onIntentJobError: onJobError,
    onUserCancel,
  };
}
