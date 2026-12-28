import type {
  AgentIntentCraft,
  AgentIntentErrorType,
  AgentIntentSignature,
} from "@domain/entity-agent-intent";
import { isDeviceDisconnectedError, type Job } from "@features/platform-device-intent";
import { Observable } from "rxjs";
import { AgentIntentCraftExpiredError, AgentIntentRequestError } from "./errors";
import { decodeRawTransaction } from "./rawTransaction";
import { toEvmIntentSignature, toSolanaIntentSignature } from "./signature";
import type {
  AgentIntentBroadcastOutcome,
  AgentIntentSignIntentInput,
  AgentIntentSignIntentJobState,
  AgentIntentSignIntentResult,
  AgentIntentSignSession,
  AgentIntentSignStage,
} from "./types";

export const SOLANA_CRAFT_LIFETIME_MS = 45_000;
export const BROADCAST_POLL_INTERVAL_MS = 1_000;
export const BROADCAST_POLL_ATTEMPTS = 8;
export const REQUEST_TIMEOUT_MS = 15_000;

const USER_REFUSED_ERROR_NAME = "UserRefusedOnDevice";
const RETRYABLE_CRAFT_ERRORS: ReadonlySet<AgentIntentErrorType> = new Set([
  "stale_revision",
  "duplicate_event",
]);

const SUBMITTED_STATUSES: ReadonlySet<string> = new Set([
  "signed",
  "broadcast",
  "success",
  "failed",
]);

class JobTornDown extends Error {}

class RequestTimeout extends Error {}

function withTimeout<T>(
  request: (signal: AbortSignal) => Promise<T>,
  jobSignal?: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const abortRequest = () => controller.abort();
  if (jobSignal?.aborted) abortRequest();
  jobSignal?.addEventListener("abort", abortRequest, { once: true });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new RequestTimeout("Agent Intent request timed out"));
    }, REQUEST_TIMEOUT_MS);
  });
  return Promise.race([request(controller.signal), timeout]).finally(() => {
    clearTimeout(timer);
    jobSignal?.removeEventListener("abort", abortRequest);
  });
}

function mayHaveReachedTheBff(error: unknown): boolean {
  if (error instanceof RequestTimeout) return true;
  if (!(error instanceof AgentIntentRequestError)) return false;
  const { failure } = error;
  if (failure.kind === "http") return failure.status >= 500;
  return (
    failure.kind === "network" ||
    failure.kind === "unknown" ||
    failure.kind === "unreadable-response"
  );
}

function isUserRefusal(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === USER_REFUSED_ERROR_NAME
  );
}

function hasErrorType(error: unknown, types: ReadonlySet<AgentIntentErrorType>): boolean {
  if (!(error instanceof AgentIntentRequestError) || error.failure.kind !== "http") return false;
  const { type } = error.failure;
  return type !== undefined && types.has(type);
}

const STALE_REVISION: ReadonlySet<AgentIntentErrorType> = new Set(["stale_revision"]);
const BROADCAST_REJECTED: ReadonlySet<AgentIntentErrorType> = new Set(["broadcast_rejected"]);

const isStaleRevision = (error: unknown) => hasErrorType(error, STALE_REVISION);
const isBroadcastRejected = (error: unknown) => hasErrorType(error, BROADCAST_REJECTED);

function toError(error: unknown): Error {
  if (error instanceof Error) return error;
  const tag = typeof error === "object" && error !== null ? Reflect.get(error, "_tag") : undefined;
  return new Error(typeof tag === "string" ? tag : String(error), { cause: error });
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function toOutcome(status: string): AgentIntentBroadcastOutcome {
  if (status === "success" || status === "failed") return status;
  return "pending";
}

export const agentIntentSignIntentJob: Job<
  AgentIntentSignIntentJobState,
  AgentIntentSignIntentInput,
  AgentIntentSignIntentResult
> = ({ deviceConnectionResult, input, onResult }) =>
  new Observable<AgentIntentSignIntentJobState>(subscriber => {
    const { dmk, sessionId, connectedDevice, compatDeviceName } = deviceConnectionResult;
    const session: AgentIntentSignSession = { dmk, sessionId, connectedDevice };
    const { derivationPath, signer, requests, submission } = input;
    const controller = new AbortController();
    let stage: AgentIntentSignStage = "craft";
    let canRetry = false;

    const ensureRunning = () => {
      if (subscriber.closed) throw new JobTornDown();
    };

    const emit = (state: AgentIntentSignIntentJobState) => {
      ensureRunning();
      subscriber.next(state);
    };

    const craft = async (): Promise<AgentIntentCraft> => {
      try {
        return await withTimeout(requests.craft, controller.signal);
      } catch (error) {
        if (!hasErrorType(error, RETRYABLE_CRAFT_ERRORS)) throw error;
        ensureRunning();
        return withTimeout(requests.craft, controller.signal);
      }
    };

    const sign = async (crafted: AgentIntentCraft) => {
      const transaction = decodeRawTransaction(crafted.rawTransaction, signer.family);
      emit({
        type: "signing",
        deviceModelId: connectedDevice.modelId,
        deviceName: compatDeviceName,
      });
      if (signer.family === "evm") {
        const signature = await signer.signTransaction(
          session,
          derivationPath,
          transaction,
          controller.signal,
        );
        return toEvmIntentSignature(signature, transaction);
      }
      const signature = await signer.signTransaction(
        session,
        derivationPath,
        transaction,
        controller.signal,
      );
      return toSolanaIntentSignature(signature);
    };

    const followBroadcast = async (): Promise<AgentIntentBroadcastOutcome> => {
      for (let attempt = 0; attempt < BROADCAST_POLL_ATTEMPTS; attempt++) {
        await wait(BROADCAST_POLL_INTERVAL_MS);
        ensureRunning();
        const outcome = toOutcome(await withTimeout(requests.readStatus).catch(() => "pending"));
        if (outcome !== "pending") return outcome;
      }
      return "pending";
    };

    const finish = (outcome: AgentIntentBroadcastOutcome) => {
      ensureRunning();
      const transactionId = submission.current?.transactionId;
      onResult({ type: "submitted", transactionId, outcome });
      subscriber.next({ type: "submitted", transactionId, outcome });
      subscriber.complete();
    };

    const followSubmission = async () => {
      emit({ type: "broadcasting" });
      finish(await followBroadcast());
    };

    const wasSubmittedDespiteError = async (error: unknown): Promise<boolean> => {
      if (!mayHaveReachedTheBff(error)) return false;
      const status = await withTimeout(requests.readStatus).catch(() => null);
      return status !== null && SUBMITTED_STATUSES.has(status);
    };

    const submitSignature = async (
      signature: AgentIntentSignature,
      revision: AgentIntentCraft["revision"],
    ) => {
      try {
        return await withTimeout(signal => requests.submit(signature, revision, signal));
      } catch (error) {
        if (await wasSubmittedDespiteError(error)) return {};
        throw error;
      }
    };

    const signAndSubmit = async (isRetry: boolean): Promise<void> => {
      stage = "craft";
      emit({ type: "crafting" });
      const crafted = await craft();
      const craftedAt = Date.now();
      stage = "sign";
      const signature = await sign(crafted);
      const isExpired =
        signer.family === "solana" && Date.now() - craftedAt > SOLANA_CRAFT_LIFETIME_MS;
      if (isExpired && isRetry) {
        throw new AgentIntentCraftExpiredError(
          "The transaction was signed too late to be submitted: start a new review",
        );
      }
      if (isExpired) return signAndSubmit(true);

      stage = "submit";
      emit({ type: "submitting" });
      const request = submitSignature(signature, crafted.revision);
      submission.inFlight = request;
      try {
        submission.current = await request;
      } catch (error) {
        if (isBroadcastRejected(error)) return finish("failed");
        if (isStaleRevision(error) && !isRetry) return signAndSubmit(true);
        throw error;
      } finally {
        const isSettledForThisJob = submission.inFlight === request && !subscriber.closed;
        if (isSettledForThisJob) submission.inFlight = null;
      }
      return followSubmission();
    };

    const settlePreviousSubmit = async (): Promise<boolean> => {
      const previous = submission.inFlight;
      if (!previous) return false;
      emit({ type: "submitting" });
      try {
        submission.current = await previous;
      } catch (error) {
        if (!isBroadcastRejected(error)) return false;
        finish("failed");
        return true;
      }
      await followSubmission();
      return true;
    };

    const start = async () => {
      if (submission.current) return followSubmission();
      if (await settlePreviousSubmit()) return;
      return signAndSubmit(false);
    };

    const run = () => {
      start().catch(fail);
    };

    const retry = () => {
      if (!canRetry) return;
      canRetry = false;
      run();
    };

    const fail = (error: unknown) => {
      if (error instanceof JobTornDown || subscriber.closed) return;
      if (isDeviceDisconnectedError(error)) {
        subscriber.error(error);
        return;
      }
      if (isUserRefusal(error)) {
        canRetry = true;
        subscriber.next({ type: "refused", retry });
        return;
      }
      const failure = toError(error);
      onResult({ type: "failed", error: failure, stage });
      subscriber.next({ type: "error", error: failure });
      subscriber.complete();
    };

    run();

    return () => controller.abort();
  });
