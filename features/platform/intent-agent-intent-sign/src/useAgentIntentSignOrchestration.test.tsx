import React, { type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { act, renderHook, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import {
  AGENT_INTENT_CRAFT_URL,
  AGENT_INTENT_SIGNATURE_URL,
  AGENT_INTENT_URL,
  agentIntentErrorResponse,
  listenToAgentIntentApi,
  mockAgentIntentApiExtraArgument,
  mockAgentIntentAuthMiddleware,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import type { AgentIntentSignature } from "@domain/entity-agent-intent";
import {
  mockAgentIntentRecord,
  mockAgentIntentSignatureReceipt,
  mockEvmAgentIntentCraft,
} from "@domain/entity-agent-intent/schema.mock";
import type { AgentIntentSwapCraftParameters } from "@domain/api-agent-intent";
import { agentIntentApi } from "@shared/api-services";
import { AgentIntentRequestError } from "./errors";
import { agentIntentSignIntentDefinition } from "./intentDefinition";
import type { AgentIntentSignIntentPlatformDefinition, AgentIntentSignIntentResult } from "./types";
import { useAgentIntentSignOrchestration } from "./useAgentIntentSignOrchestration";

const INTENT = mockAgentIntentRecord({ status: "crafted" });
const SIGNATURE = `0x${"ab".repeat(64)}1b` as AgentIntentSignature;
const PLATFORM_DEFINITION: AgentIntentSignIntentPlatformDefinition = {
  ...agentIntentSignIntentDefinition,
  component: () => null,
};
const SIGNER = { family: "evm", signTransaction: jest.fn() } as const;
const NEVER_ABORTED = new AbortController().signal;
const SWAP = {
  recipient: "0x1111111254eeb25477b68fb85ed929f73a960582",
  data: "0x12aa3caf",
  amount: 10n ** 18n,
} as const;

const server = listenToAgentIntentApi();

function renderOrchestration(
  buildDeviceInitializationInput: () => Promise<string> = () => Promise.resolve("init-input"),
  prepareSwap?: (signal: AbortSignal) => Promise<AgentIntentSwapCraftParameters>,
) {
  const store = configureStore({
    reducer: { [agentIntentApi.reducerPath]: agentIntentApi.reducer },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({ thunk: { extraArgument: mockAgentIntentApiExtraArgument() } })
        .concat(mockAgentIntentAuthMiddleware())
        .concat(agentIntentApi.middleware),
  });
  const onFinish = jest.fn<void, [AgentIntentSignIntentResult]>();
  const onInitializationFailed = jest.fn<void, [Error]>();
  const onCancel = jest.fn<void, [string | null]>();
  const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
    <Provider store={store}>{children}</Provider>
  );
  const view = renderHook(
    () =>
      useAgentIntentSignOrchestration({
        intentId: INTENT.id,
        derivationPath: "44'/60'/0'/0/0",
        signer: SIGNER,
        prepareSwap,
        platformDefinition: PLATFORM_DEFINITION,
        buildDeviceInitializationInput,
        onFinish,
        onInitializationFailed,
        onCancel,
      }),
    { wrapper },
  );
  return { ...view, onFinish, onInitializationFailed, onCancel };
}

async function settleInAct<T>(request: () => Promise<T>): Promise<T> {
  let settled: { value: T } | undefined;
  await act(async () => {
    settled = { value: await request() };
  });
  if (!settled) throw new Error("The request did not settle");
  return settled.value;
}

async function renderReadyOrchestration(
  prepareSwap?: (signal: AbortSignal) => Promise<AgentIntentSwapCraftParameters>,
) {
  const view = renderOrchestration(undefined, prepareSwap);
  await waitFor(() => expect(view.result.current.deviceInitializationInput).not.toBeNull());
  return view;
}

describe("useAgentIntentSignOrchestration", () => {
  it("should expose the device initialization input once built", async () => {
    const { result } = renderOrchestration();

    expect(result.current.deviceInitializationInput).toBeNull();
    await waitFor(() => expect(result.current.deviceInitializationInput).toBe("init-input"));
    expect(result.current.intent.input.derivationPath).toBe("44'/60'/0'/0/0");
    expect(result.current.intent.input.signer).toBe(SIGNER);
  });

  it("should report an initialization failure, not a job result, when the device initialization input cannot be built", async () => {
    const error = new Error("no currency");
    const { onFinish, onInitializationFailed } = renderOrchestration(() => Promise.reject(error));

    await waitFor(() => expect(onInitializationFailed).toHaveBeenCalledWith(error));
    expect(onInitializationFailed).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("should craft, submit and read the status of the intent through the BFF", async () => {
    let submittedBody: unknown;
    server.use(
      http.post(AGENT_INTENT_CRAFT_URL, () => HttpResponse.json(mockEvmAgentIntentCraft())),
      http.post(AGENT_INTENT_SIGNATURE_URL, async ({ request }) => {
        submittedBody = await request.json();
        return HttpResponse.json(mockAgentIntentSignatureReceipt());
      }),
      http.get(AGENT_INTENT_URL, () => HttpResponse.json({ ...INTENT, status: "success" })),
    );
    const { result } = await renderReadyOrchestration();
    const { requests } = result.current.intent.input;

    expect(await settleInAct(() => requests.craft(NEVER_ABORTED))).toEqual(
      mockEvmAgentIntentCraft(),
    );
    expect(await settleInAct(() => requests.submit(SIGNATURE, 3, NEVER_ABORTED))).toEqual(
      mockAgentIntentSignatureReceipt(),
    );
    expect(await settleInAct(() => requests.readStatus(NEVER_ABORTED))).toBe("success");
    expect(submittedBody).toEqual({ signature: SIGNATURE, revision: 3 });
  });

  it("should prepare the swap before each craft and post its parameters", async () => {
    const craftedBodies: unknown[] = [];
    server.use(
      http.post(AGENT_INTENT_CRAFT_URL, async ({ request }) => {
        craftedBodies.push(await request.json());
        return HttpResponse.json(mockEvmAgentIntentCraft());
      }),
    );
    const prepareSwap = jest
      .fn<Promise<AgentIntentSwapCraftParameters>, [AbortSignal]>()
      .mockResolvedValueOnce({ ...SWAP, gasLimit: 300000 })
      .mockResolvedValueOnce({ ...SWAP, gasLimit: 310000 });
    const { result } = await renderReadyOrchestration(prepareSwap);
    const { requests } = result.current.intent.input;

    await settleInAct(() => requests.craft(NEVER_ABORTED));
    await settleInAct(() => requests.craft(NEVER_ABORTED));

    expect(prepareSwap).toHaveBeenNthCalledWith(1, NEVER_ABORTED);
    expect(craftedBodies).toEqual([
      {
        recipient: SWAP.recipient,
        data: SWAP.data,
        amount: "1000000000000000000",
        gasLimit: 300000,
      },
      {
        recipient: SWAP.recipient,
        data: SWAP.data,
        amount: "1000000000000000000",
        gasLimit: 310000,
      },
    ]);
  });

  it("should not craft a swap that could not be prepared, and keep the preparation error", async () => {
    const craft = jest.fn(() => HttpResponse.json(mockEvmAgentIntentCraft()));
    server.use(http.post(AGENT_INTENT_CRAFT_URL, craft));
    const noRoute = new Error("No route available");
    const { result } = await renderReadyOrchestration(() => Promise.reject(noRoute));

    const error = await settleInAct(() =>
      result.current.intent.input.requests.craft(NEVER_ABORTED).catch((e: unknown) => e),
    );

    expect(error).toBe(noRoute);
    expect(craft).not.toHaveBeenCalled();
  });

  it("should not post the craft when the swap is prepared after the craft was aborted", async () => {
    const craft = jest.fn(() => HttpResponse.json(mockEvmAgentIntentCraft()));
    server.use(http.post(AGENT_INTENT_CRAFT_URL, craft));
    const craftTimeout = new AbortController();
    const { result } = await renderReadyOrchestration(() => {
      craftTimeout.abort();
      return Promise.resolve({ ...SWAP, gasLimit: 300000 });
    });

    const error = await settleInAct(() =>
      result.current.intent.input.requests.craft(craftTimeout.signal).catch((e: unknown) => e),
    );

    expect(error).toBeInstanceOf(AgentIntentRequestError);
    expect(craft).not.toHaveBeenCalled();
  });

  it("should reject with the BFF error type", async () => {
    server.use(
      http.post(AGENT_INTENT_CRAFT_URL, () =>
        agentIntentErrorResponse(409, "Revision moved", "stale_revision"),
      ),
    );
    const { result } = await renderReadyOrchestration();

    const error = await settleInAct(() =>
      result.current.intent.input.requests.craft(NEVER_ABORTED).catch((e: unknown) => e),
    );

    expect(error).toBeInstanceOf(AgentIntentRequestError);
    expect((error as AgentIntentRequestError).failure).toEqual({
      kind: "http",
      status: 409,
      type: "stale_revision",
      message: "Revision moved",
    });
  });

  it("should abort a status read, so the next one reaches the BFF instead of joining it", async () => {
    let reads = 0;
    server.use(
      http.get(AGENT_INTENT_URL, async () => {
        reads += 1;
        if (reads === 1) await delay("infinite");
        return HttpResponse.json({ ...INTENT, status: "success" });
      }),
    );
    const { result } = await renderReadyOrchestration();
    const { requests } = result.current.intent.input;
    const controller = new AbortController();
    let hungRead: Promise<unknown> = Promise.resolve();
    act(() => {
      hungRead = requests.readStatus(controller.signal).catch((e: unknown) => e);
    });
    await waitFor(() => expect(reads).toBe(1));

    act(() => controller.abort());

    expect(await settleInAct(() => hungRead)).toBeInstanceOf(AgentIntentRequestError);
    expect(await settleInAct(() => requests.readStatus(NEVER_ABORTED))).toBe("success");
  });

  it("should finish with the job result once the job completes", async () => {
    const { result, onFinish } = await renderReadyOrchestration();
    const jobResult: AgentIntentSignIntentResult = {
      type: "submitted",
      transactionId: "0xabc",
      outcome: "success",
    };

    act(() => {
      result.current.intent.onResult?.(jobResult);
      result.current.onIntentJobComplete();
    });

    expect(onFinish).toHaveBeenCalledWith(jobResult);
  });

  it("should not finish when the job completes without a result", async () => {
    const { result, onFinish } = await renderReadyOrchestration();

    act(() => result.current.onIntentJobComplete());

    expect(onFinish).not.toHaveBeenCalled();
  });

  it("should cancel with the error screen the user closed", async () => {
    const { result, onCancel } = await renderReadyOrchestration();

    act(() => result.current.onUserCancel("UserRefusedOnDevice"));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledWith("UserRefusedOnDevice");
  });

  it("should finish as a pending broadcast, then cancel, when the user closes after the submit was accepted", async () => {
    const { result, onFinish, onCancel } = await renderReadyOrchestration();
    result.current.intent.input.submission.current = { transactionId: "0xabc" };

    act(() => result.current.onUserCancel(null));

    expect(onFinish).toHaveBeenCalledWith({
      type: "submitted",
      transactionId: "0xabc",
      outcome: "pending",
    });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("should not finish again when the user closes the result of a completed job", async () => {
    const { result, onFinish, onCancel } = await renderReadyOrchestration();
    const jobResult: AgentIntentSignIntentResult = {
      type: "submitted",
      transactionId: "0xabc",
      outcome: "success",
    };
    result.current.intent.input.submission.current = { transactionId: "0xabc" };

    act(() => {
      result.current.intent.onResult?.(jobResult);
      result.current.onIntentJobComplete();
    });
    act(() => result.current.onUserCancel(null));

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(jobResult);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
