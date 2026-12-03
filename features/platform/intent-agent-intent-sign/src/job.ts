import type { AgentIntentCraft, AgentIntentErrorType } from "@domain/entity-agent-intent";
import { isDeviceDisconnectedError, type Job } from "@features/platform-device-intent";
import { Observable } from "rxjs";
import { AgentIntentRequestError } from "./errors";
import { decodeRawTransaction } from "./rawTransaction";
import { toEvmIntentSignature, toSolanaIntentSignature } from "./signature";
import type {
  AgentIntentBroadcastOutcome,
  AgentIntentSignIntentInput,
  AgentIntentSignIntentJobState,
  AgentIntentSignIntentResult,
  AgentIntentSignSession,
} from "./types";

export const SOLANA_CRAFT_LIFETIME_MS = 45_000;
export const BROADCAST_POLL_INTERVAL_MS = 1_000;
export const BROADCAST_POLL_ATTEMPTS = 8;

const USER_REFUSED_ERROR_NAME = "UserRefusedOnDevice";
const RETRYABLE_CRAFT_ERRORS: ReadonlySet<AgentIntentErrorType> = new Set([
  "stale_revision",
  "duplicate_event",
]);

class JobTornDown extends Error {}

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

const isStaleRevision = (error: unknown) => hasErrorType(error, STALE_REVISION);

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
    const { derivationPath, signer, requests } = input;
    const controller = new AbortController();

    const ensureRunning = () => {
      if (subscriber.closed) throw new JobTornDown();
    };

    const emit = (state: AgentIntentSignIntentJobState) => {
      ensureRunning();
      subscriber.next(state);
    };

    const craft = async (): Promise<AgentIntentCraft> => {
      try {
        return await requests.craft();
      } catch (error) {
        if (!hasErrorType(error, RETRYABLE_CRAFT_ERRORS)) throw error;
        ensureRunning();
        return requests.craft();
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
        const outcome = toOutcome(await requests.readStatus().catch(() => "pending"));
        if (outcome !== "pending") return outcome;
      }
      return "pending";
    };

    const signAndSubmit = async (isRetry: boolean): Promise<void> => {
      emit({ type: "crafting" });
      const crafted = await craft();
      const craftedAt = Date.now();
      const signature = await sign(crafted);
      const isExpired =
        signer.family === "solana" && Date.now() - craftedAt > SOLANA_CRAFT_LIFETIME_MS;
      if (isExpired && !isRetry) return signAndSubmit(true);

      emit({ type: "submitting" });
      const receipt = await requests.submit(signature, crafted.revision).catch((error: unknown) => {
        if (isStaleRevision(error) && !isRetry) return null;
        throw error;
      });
      if (!receipt) return signAndSubmit(true);
      emit({ type: "submitted", outcome: "pending" });
      const outcome = await followBroadcast();
      ensureRunning();
      onResult({ type: "submitted", transactionId: receipt.transactionId, outcome });
      subscriber.next({ type: "submitted", outcome });
      subscriber.complete();
    };

    const fail = (error: unknown) => {
      if (error instanceof JobTornDown || subscriber.closed) return;
      if (isDeviceDisconnectedError(error)) {
        subscriber.error(error);
        return;
      }
      if (isUserRefusal(error)) {
        onResult({ type: "refused", error: toError(error) });
        subscriber.next({ type: "refused" });
      } else {
        const failure = toError(error);
        onResult({ type: "failed", error: failure });
        subscriber.next({ type: "error", error: failure });
      }
      subscriber.complete();
    };

    signAndSubmit(false).catch(fail);

    return () => controller.abort();
  });
