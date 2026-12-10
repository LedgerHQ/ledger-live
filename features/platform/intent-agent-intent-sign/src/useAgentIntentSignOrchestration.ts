import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SerializedError } from "@reduxjs/toolkit";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  agentIntentReviewerApi,
  readAgentIntentFailure,
  useCraftAgentIntentMutation,
  useSubmitAgentIntentSignatureMutation,
  type AgentIntentFailure,
  type AgentIntentSwapCraftParameters,
} from "@domain/api-agent-intent";
import type { AgentIntentId } from "@domain/entity-agent-intent";
import { createIntent } from "@features/platform-device-intent";
import { AgentIntentRequestError } from "./errors";
import type {
  AgentIntentSignIntent,
  AgentIntentSignIntentPlatformDefinition,
  AgentIntentSignIntentResult,
  AgentIntentSignRequests,
  AgentIntentSubmission,
  AgentIntentTransactionSigner,
} from "./types";

export type UseAgentIntentSignOrchestrationParams<
  InitInput,
  ExtraProps = undefined,
  CancelReason = void,
> = Readonly<{
  intentId: AgentIntentId;
  derivationPath: string;
  signer: AgentIntentTransactionSigner;
  prepareSwap?: (signal: AbortSignal) => Promise<AgentIntentSwapCraftParameters>;
  platformDefinition: AgentIntentSignIntentPlatformDefinition<ExtraProps>;
  buildDeviceInitializationInput: () => Promise<InitInput>;
  onFinish: (result: AgentIntentSignIntentResult) => void;
  onInitializationFailed: (error: Error) => void;
  onCancel: (reason: CancelReason) => void;
}>;

export type AgentIntentSignOrchestration<
  InitInput,
  ExtraProps = undefined,
  CancelReason = void,
> = Readonly<{
  deviceInitializationInput: InitInput | null;
  intent: AgentIntentSignIntent<ExtraProps>;
  onIntentJobComplete: () => void;
  onUserCancel: (reason: CancelReason) => void;
}>;

function toRequestError(error: FetchBaseQueryError | SerializedError): never {
  throw new AgentIntentRequestError(
    readAgentIntentFailure(error) ?? {
      kind: "unknown",
    },
    { cause: error },
  );
}

const ABORTED_REQUEST: AgentIntentFailure = { kind: "unknown", message: "Aborted" };

type AbortableRequest<T> = Readonly<{ abort: () => void; unwrap: () => Promise<T> }>;

function unwrapUntilAborted<T>(request: AbortableRequest<T>, signal: AbortSignal): Promise<T> {
  signal.addEventListener("abort", () => request.abort(), { once: true });
  return request.unwrap();
}

function useAgentIntentSignRequests(
  intentId: AgentIntentId,
  prepareSwap: UseAgentIntentSignOrchestrationParams<unknown>["prepareSwap"],
): AgentIntentSignRequests {
  const [craft] = useCraftAgentIntentMutation();
  const [submit] = useSubmitAgentIntentSignatureMutation();
  const [readIntent] = agentIntentReviewerApi.useLazyGetAgentIntentQuery();

  return {
    craft: async signal => {
      const swap = await prepareSwap?.(signal);
      if (signal.aborted) throw new AgentIntentRequestError(ABORTED_REQUEST);
      return unwrapUntilAborted(craft({ intentId, swap }), signal).catch(toRequestError);
    },
    submit: (signature, revision, signal) =>
      unwrapUntilAborted(submit({ intentId, signature, revision }), signal).catch(toRequestError),
    readStatus: signal =>
      unwrapUntilAborted(readIntent(intentId, false), signal)
        .then(record => record.status)
        .catch(toRequestError),
  };
}

export function useAgentIntentSignOrchestration<
  InitInput,
  ExtraProps = undefined,
  CancelReason = void,
>({
  intentId,
  derivationPath,
  signer,
  prepareSwap,
  platformDefinition,
  buildDeviceInitializationInput,
  onFinish,
  onInitializationFailed,
  onCancel,
}: UseAgentIntentSignOrchestrationParams<
  InitInput,
  ExtraProps,
  CancelReason
>): AgentIntentSignOrchestration<InitInput, ExtraProps, CancelReason> {
  const requests = useAgentIntentSignRequests(intentId, prepareSwap);
  const [deviceInitializationInput, setDeviceInitializationInput] = useState<InitInput | null>(
    null,
  );

  // A new init input or intent while the job runs is an executor invalidOperation.
  const latestRef = useRef({
    onFinish,
    onInitializationFailed,
    onCancel,
    buildDeviceInitializationInput,
  });

  const [{ intent, readResult, readAcceptedSubmission, updateRequests }] = useState(() => {
    let lastResult: AgentIntentSignIntentResult | null = null;
    let currentRequests = requests;
    const submission: AgentIntentSubmission = { current: null, inFlight: null };
    return {
      intent: createIntent(
        platformDefinition,
        {
          derivationPath,
          signer,
          requests: {
            craft: signal => currentRequests.craft(signal),
            submit: (signature, revision, signal) =>
              currentRequests.submit(signature, revision, signal),
            readStatus: signal => currentRequests.readStatus(signal),
          },
          submission,
        },
        {
          onResult: result => {
            lastResult = result;
          },
        },
      ),
      readResult: () => lastResult,
      readAcceptedSubmission: () => submission.current,
      updateRequests: (next: AgentIntentSignRequests) => {
        currentRequests = next;
      },
    };
  });

  useLayoutEffect(() => {
    latestRef.current = {
      onFinish,
      onInitializationFailed,
      onCancel,
      buildDeviceInitializationInput,
    };
    updateRequests(requests);
  });

  useEffect(() => {
    let isCancelled = false;
    latestRef.current
      .buildDeviceInitializationInput()
      .then(input => {
        if (!isCancelled) setDeviceInitializationInput(input);
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        latestRef.current.onInitializationFailed(
          error instanceof Error ? error : new Error(String(error)),
        );
      });
    return () => {
      isCancelled = true;
    };
  }, []);

  const hasFinishedRef = useRef(false);
  const finish = useCallback((result: AgentIntentSignIntentResult) => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    latestRef.current.onFinish(result);
  }, []);

  const onIntentJobComplete = useCallback(() => {
    const result = readResult();
    if (result) finish(result);
  }, [readResult, finish]);

  const onUserCancel = useCallback(
    (reason: CancelReason) => {
      const accepted = readAcceptedSubmission();
      if (accepted) {
        finish({ type: "submitted", transactionId: accepted.transactionId, outcome: "pending" });
      }
      latestRef.current.onCancel(reason);
    },
    [readAcceptedSubmission, finish],
  );

  return { deviceInitializationInput, intent, onIntentJobComplete, onUserCancel };
}
