import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SerializedError } from "@reduxjs/toolkit";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  agentIntentReviewerApi,
  readAgentIntentFailure,
  useCraftAgentIntentMutation,
  useSubmitAgentIntentSignatureMutation,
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

export type UseAgentIntentSignOrchestrationParams<InitInput, ExtraProps = undefined> = Readonly<{
  intentId: AgentIntentId;
  derivationPath: string;
  signer: AgentIntentTransactionSigner;
  platformDefinition: AgentIntentSignIntentPlatformDefinition<ExtraProps>;
  buildDeviceInitializationInput: () => Promise<InitInput>;
  onFinish: (result: AgentIntentSignIntentResult) => void;
  onInitializationFailed: (error: Error) => void;
  onCancel: () => void;
}>;

export type AgentIntentSignOrchestration<InitInput, ExtraProps = undefined> = Readonly<{
  deviceInitializationInput: InitInput | null;
  intent: AgentIntentSignIntent<ExtraProps>;
  onIntentJobComplete: () => void;
  onUserCancel: () => void;
}>;

function toRequestError(error: FetchBaseQueryError | SerializedError): never {
  throw new AgentIntentRequestError(
    readAgentIntentFailure(error) ?? {
      kind: "unknown",
    },
    { cause: error },
  );
}

function useAgentIntentSignRequests(intentId: AgentIntentId): AgentIntentSignRequests {
  const [craft] = useCraftAgentIntentMutation();
  const [submit] = useSubmitAgentIntentSignatureMutation();
  const [readIntent] = agentIntentReviewerApi.useLazyGetAgentIntentQuery();

  return {
    craft: () => craft(intentId).unwrap().catch(toRequestError),
    submit: (signature, revision) =>
      submit({ intentId, signature, revision }).unwrap().catch(toRequestError),
    readStatus: () =>
      readIntent(intentId, false)
        .unwrap()
        .then(record => record.status)
        .catch(toRequestError),
  };
}

export function useAgentIntentSignOrchestration<InitInput, ExtraProps = undefined>({
  intentId,
  derivationPath,
  signer,
  platformDefinition,
  buildDeviceInitializationInput,
  onFinish,
  onInitializationFailed,
  onCancel,
}: UseAgentIntentSignOrchestrationParams<InitInput, ExtraProps>): AgentIntentSignOrchestration<
  InitInput,
  ExtraProps
> {
  const requests = useAgentIntentSignRequests(intentId);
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

  const [{ intent, readResult, updateRequests }] = useState(() => {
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
            craft: () => currentRequests.craft(),
            submit: (signature, revision) => currentRequests.submit(signature, revision),
            readStatus: () => currentRequests.readStatus(),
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

  const onIntentJobComplete = useCallback(() => {
    const result = readResult();
    if (result) latestRef.current.onFinish(result);
  }, [readResult]);

  const onUserCancel = useCallback(() => latestRef.current.onCancel(), []);

  return { deviceInitializationInput, intent, onIntentJobComplete, onUserCancel };
}
