import {
  isDeviceDisconnectedError,
  type DeviceConnectionResult,
  type Job,
} from "@features/platform-device-intent";
import { Observable, type Subscriber } from "rxjs";
import type { KeyRingClient, KeyRingDeviceCallbacks } from "../../types";
import type { LedgerSyncResultOrder } from "../../intents/ledgerSyncResultOrder";
import { isUserRefusedOnDevice, mapLedgerSyncErrorToFailure } from "../../intents/failure";
import type {
  LedgerSyncAwaitingDeviceConfirmationJobState,
  LedgerSyncCompletedJobState,
  LedgerSyncDeviceRejectedJobState,
  LedgerSyncJobState,
  LedgerSyncPendingJobState,
  LedgerSyncProcessingJobState,
} from "../../intents/jobState";
import { toError } from "../errors";

/** Emits the terminal `failed` state for `error` and completes the job. */
export function failJob(subscriber: JobSubscriber, error: unknown): void {
  subscriber.next(mapLedgerSyncErrorToFailure(error));
  subscriber.complete();
}

/** Hands `result` to `onResult`, then emits `completed`; a throwing `onResult` errors the job. */
export function completeJob<Result>(
  subscriber: JobSubscriber,
  onResult: (result: Result) => void,
  result: Result,
): void {
  try {
    onResult(result);
  } catch (error) {
    subscriber.error(error);
    return;
  }
  subscriber.next(COMPLETED);
  subscriber.complete();
}

/** The device part is done, so the app must still store the result once nobody watches the job. */
export function deliverLateResult<Result>(
  onResult: (result: Result) => void,
  result: Result,
): void {
  try {
    onResult(result);
  } catch (error) {
    // The subscriber is closed, so the throw cannot end the job: only the log reports it.
    console.error("Ledger Sync: storing a late result failed", error);
  }
}

/** The session client of the run, or undefined after failing the job with the build error. */
export function tryCreateSessionClient(
  client: KeyRingClient,
  { dmk, sessionId }: DeviceConnectionResult,
  subscriber: JobSubscriber,
): KeyRingClient | undefined {
  try {
    return client.forDeviceSession({ dmk, sessionId });
  } catch (error) {
    failJob(subscriber, error);
    return undefined;
  }
}

/** Device callbacks that emit the confirmation states, only while the run is the current one. */
export function createDeviceCallbacks(
  subscriber: JobSubscriber,
  { connectedDevice, compatDeviceName }: DeviceConnectionResult,
  isCurrentRun: () => boolean,
): KeyRingDeviceCallbacks {
  return {
    onStartRequestUserInteraction() {
      if (!isCurrentRun()) return;
      const awaiting: LedgerSyncAwaitingDeviceConfirmationJobState = {
        type: "awaiting-device-confirmation",
        deviceModelId: connectedDevice.modelId,
        deviceName: compatDeviceName,
      };
      subscriber.next(awaiting);
    },
    onEndRequestUserInteraction() {
      if (isCurrentRun()) subscriber.next(PROCESSING);
    },
  };
}

/** Routes a call error: a disconnection errors the job, a refusal offers `retry`, the rest fail. */
export function handleCallError(
  subscriber: JobSubscriber,
  error: unknown,
  retry: () => void,
): void {
  if (isDeviceDisconnectedError(error)) {
    subscriber.error(error);
    return;
  }
  if (isUserRefusedOnDevice(error)) {
    const rejected: LedgerSyncDeviceRejectedJobState = {
      type: "device-rejected",
      error: toError(error),
      retry,
    };
    subscriber.next(rejected);
    return;
  }
  failJob(subscriber, error);
}

/** The state of one job subscription: what its runs share, and the token of the latest run. */
export type LedgerSyncRunContext<Input extends LedgerSyncJobInput, Result> = {
  readonly subscriber: JobSubscriber;
  readonly client: KeyRingClient;
  readonly input: Input;
  readonly onResult: (result: Result) => void;
  readonly connection: DeviceConnectionResult;
  /** The token of the latest run: an older run no longer reports anything. */
  latestRunToken: number;
};

/** The context of one job subscription, before its first run. */
export function createLedgerSyncRunContext<Input extends LedgerSyncJobInput, Result>(
  subscriber: JobSubscriber,
  client: KeyRingClient,
  input: Input,
  onResult: (result: Result) => void,
  connection: DeviceConnectionResult,
): LedgerSyncRunContext<Input, Result> {
  return { subscriber, client, input, onResult, connection, latestRunToken: 0 };
}

/** True while the run of `token` is the latest one and the executor still watches the job. */
export function isCurrentRun(
  context: LedgerSyncRunContext<LedgerSyncJobInput, never>,
  token: number,
): boolean {
  return !context.subscriber.closed && token === context.latestRunToken;
}

/** Starts a run: takes its ticket, emits `pending`, then settles the device call. */
export function startRun<Input extends LedgerSyncJobInput, Result>(
  context: LedgerSyncRunContext<Input, Result>,
  call: LedgerSyncDeviceCall<Input, Result>,
): void {
  const { subscriber, client, input, connection } = context;
  const token = ++context.latestRunToken;
  const ticket = input.resultOrder.take();
  const callbacks = createDeviceCallbacks(subscriber, connection, () =>
    isCurrentRun(context, token),
  );
  const retry = () => {
    if (isCurrentRun(context, token)) startRun(context, call);
  };

  subscriber.next(PENDING);
  (async () => call({ client, input, callbacks }))().then(
    result => settleResult(context, ticket, token, result),
    (error: unknown) => {
      if (isCurrentRun(context, token)) handleCallError(subscriber, error, retry);
    },
  );
}

/**
 * Settles the result of the run of `token`: dropped when a newer run started, completes the job
 * while it is watched, and reaches `onResult` as a late result unless a newer result was delivered.
 */
export function settleResult<Input extends LedgerSyncJobInput, Result>(
  context: LedgerSyncRunContext<Input, Result>,
  ticket: number,
  token: number,
  result: Result,
): void {
  if (token !== context.latestRunToken) return;
  const { subscriber, input, onResult } = context;
  if (subscriber.closed) {
    if (input.resultOrder.isStale(ticket)) return;
    input.resultOrder.markDelivered(ticket);
    deliverLateResult(onResult, result);
    return;
  }
  input.resultOrder.markDelivered(ticket);
  completeJob(subscriber, onResult, result);
}

/**
 * The DIE job of one Ledger Sync device call. Builds the client once per run, so a retry after a
 * refusal reuses it and its access token. The body only wires: the run steps are the functions
 * above.
 */
export function createLedgerSyncJob<Input extends LedgerSyncJobInput, Result>(
  call: LedgerSyncDeviceCall<Input, Result>,
): Job<LedgerSyncJobState, Input, Result> {
  return ({ deviceConnectionResult, input, onResult }) =>
    new Observable<LedgerSyncJobState>(subscriber => {
      const client = tryCreateSessionClient(input.client, deviceConnectionResult, subscriber);
      if (!client) return;
      const context = createLedgerSyncRunContext(
        subscriber,
        client,
        input,
        onResult,
        deviceConnectionResult,
      );
      startRun(context, call);
    });
}

const PENDING: LedgerSyncPendingJobState = { type: "pending" };
const PROCESSING: LedgerSyncProcessingJobState = { type: "processing" };
const COMPLETED: LedgerSyncCompletedJobState = { type: "completed" };

type LedgerSyncDeviceCall<Input, Result> = (params: {
  client: KeyRingClient;
  input: Input;
  callbacks: KeyRingDeviceCallbacks;
}) => Promise<Result>;

type JobSubscriber = Subscriber<LedgerSyncJobState>;

type LedgerSyncJobInput = Readonly<{
  client: KeyRingClient;
  resultOrder: LedgerSyncResultOrder;
}>;
