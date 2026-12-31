import { useMemo, useSyncExternalStore } from "react";
import {
  createIntent,
  isDeviceDisconnectedError,
  type ExecutorState,
} from "@features/platform-device-intent";
import {
  getShowExchangeErrorState,
  toExchangeError,
} from "@ledgerhq/live-common/exchange/intents/index";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";
import type { DeviceFlowFailure } from "@ledgerhq/live-dmk-shared";
import type { SourceFlow } from "LLD/components/DeviceIntentExecutor";
import {
  completeExchangeIntentLWDDefinition,
  showExchangeErrorIntentLWDDefinition,
  startExchangeIntentLWDDefinition,
  type ExchangeExtraProps,
} from "LLD/features/WalletApiExchange/deviceIntents/definitions";
import { useExchangeBroadcast } from "LLD/features/WalletApiExchange/hooks/useExchangeBroadcast";
import {
  deviceOwnership,
  type ExchangeDeviceSession,
  type ExchangeSession,
} from "LLD/features/WalletApiExchange/session";
import { isSponsoredExchange } from "LLD/features/WalletApiExchange/utils/isSponsoredExchange";

const deviceConnectionParams = { acceptedDeviceModelIds: [] };

export function useExchangeDeviceDialogViewModel(signal: AbortSignal) {
  const dialog = useSyncExternalStore(deviceOwnership.subscribe, deviceOwnership.getSnapshot);
  if (!dialog) return null;
  if (dialog.signal !== signal) return null;
  return { dialog, onClose: () => deviceOwnership.dismiss(dialog) };
}

export function useExchangeSession(store: ExchangeDeviceSession) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

function buildJob(phase: ExchangeSession["jobPhase"], store: ExchangeDeviceSession) {
  switch (phase.step) {
    case "start": {
      const { exchangeType, provider, exchange } = phase.request.exchangeParams;
      return {
        step: phase.step,
        intent: createIntent(
          startExchangeIntentLWDDefinition,
          {
            exchangeType: ExchangeType[exchangeType],
            provider,
            exchange,
          },
          { onResult: result => store.record(phase, result) },
        ),
      } as const;
    }
    case "confirm": {
      const request = phase.request.exchangeParams;
      const { exchangeType, provider, exchange, transaction, signature, binaryPayload } = request;
      return {
        step: phase.step,
        intent: createIntent(
          completeExchangeIntentLWDDefinition,
          {
            exchangeType,
            provider,
            exchange,
            transaction,
            signature,
            binaryPayload,
            sponsored: isSponsoredExchange(request),
          },
          { onResult: result => store.record(phase, result) },
        ),
      } as const;
    }
    case "error":
      return {
        step: phase.step,
        intent: createIntent(showExchangeErrorIntentLWDDefinition, phase.details),
      } as const;
  }
}

function sourceFlow(type: number | undefined): SourceFlow {
  if (type === ExchangeType.SWAP) return "swap";
  if (type === ExchangeType.SELL) return "buy/sell";
  return "wallet_api";
}

export function useExchangeDeviceExecutorViewModel(
  store: ExchangeDeviceSession,
  session: ExchangeSession,
) {
  const { phase, jobPhase, initializationInput } = session;
  useExchangeBroadcast(phase, store);
  const job = useMemo(() => buildJob(jobPhase, store), [jobPhase, store]);
  const analyticsProperties = useMemo(
    () => ({
      manifestId: store.manifest.id,
      manifestName: store.manifest.name,
    }),
    [store],
  );
  const intentComponentExtraProps = useMemo<ExchangeExtraProps>(
    () => (jobPhase.step === "confirm" ? { request: jobPhase.request.exchangeParams } : {}),
    [jobPhase],
  );
  const onUserCancel = (failure?: DeviceFlowFailure | null) => {
    if (store.getSnapshot() !== session) return;
    if (!failure?.countsAsFailure) return store.cancel();
    const error = new Error(failure.subError ?? failure.failureType);
    error.name = failure.failureType;
    store.cancel(error);
  };
  return {
    job,
    disconnectedError:
      phase.step === "error" && phase.deviceDisconnected
        ? getShowExchangeErrorState(phase.details)
        : null,
    executor: {
      enabled: true,
      preventFocusRestore: true,
      onIntentJobComplete: () => store.completePhase(jobPhase),
      onIntentJobError: (error: unknown) => {
        if (!isDeviceDisconnectedError(error)) store.failPhase(jobPhase, toExchangeError(error));
      },
      deviceConnectionParams,
      deviceInitializationInput: initializationInput,
      sourceFlow: sourceFlow(store.exchangeType),
      analyticsProperties,
      intentComponentExtraProps,
      cancelIntentRequestId: undefined,
      onExecutorStateChanged: (state: ExecutorState) => {
        if (state.type === "deviceDisconnected") store.deviceDisconnected(session);
      },
      onUserCancel,
    },
  };
}
