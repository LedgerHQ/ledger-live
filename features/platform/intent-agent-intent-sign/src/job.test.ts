import { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { AgentIntentCraft, AgentIntentErrorType } from "@domain/entity-agent-intent";
import {
  mockAgentIntentSignatureReceipt,
  mockEvmAgentIntentCraft,
  mockSolanaAgentIntentCraft,
} from "@domain/entity-agent-intent/schema.mock";
import { AgentIntentRequestError } from "./errors";
import {
  BROADCAST_POLL_ATTEMPTS,
  BROADCAST_POLL_INTERVAL_MS,
  REQUEST_TIMEOUT_MS,
  SOLANA_CRAFT_LIFETIME_MS,
  agentIntentSignIntentJob,
} from "./job";
import type {
  AgentIntentSignIntentJobState,
  AgentIntentSignIntentResult,
  AgentIntentSignRequests,
  AgentIntentSubmission,
  AgentIntentTransactionSigner,
  EvmTransactionSignature,
} from "./types";

const EVM_PATH = "44'/60'/0'/0/0";
const EVM_SIGNATURE: EvmTransactionSignature = { r: "0x01", s: "0x02", v: 1 };
const PADDED_R_AND_S = `${"0".repeat(63)}1${"0".repeat(63)}2`;
const EVM_SUBMITTED_SIGNATURE = `0x${PADDED_R_AND_S}1c`;
const SOLANA_SIGNATURE = new Uint8Array(64).fill(0xab);
const SOLANA_SUBMITTED_SIGNATURE = "ab".repeat(64);
const RECEIPT = mockAgentIntentSignatureReceipt();

class UserRefusedOnDevice extends Error {
  override name = "UserRefusedOnDevice";
}

const bffError = (type: AgentIntentErrorType, status = 409) =>
  new AgentIntentRequestError({ kind: "http", status, type });

function evmSigner(signTransaction = jest.fn().mockResolvedValue(EVM_SIGNATURE)) {
  return { family: "evm", signTransaction } as const;
}

function solanaSigner(signTransaction = jest.fn().mockResolvedValue(SOLANA_SIGNATURE)) {
  return { family: "solana", signTransaction } as const;
}

function requestsMock(overrides: Partial<Record<keyof AgentIntentSignRequests, jest.Mock>> = {}) {
  return {
    craft: jest.fn<Promise<AgentIntentCraft>, []>().mockResolvedValue(mockEvmAgentIntentCraft()),
    submit: jest.fn().mockResolvedValue(RECEIPT),
    readStatus: jest.fn().mockResolvedValue("success"),
    ...overrides,
  };
}

function startJob(
  signer: AgentIntentTransactionSigner,
  requests: AgentIntentSignRequests,
  submission: AgentIntentSubmission = { current: null, inFlight: null },
) {
  const states: AgentIntentSignIntentJobState[] = [];
  const results: AgentIntentSignIntentResult[] = [];
  let error: unknown;
  let isCompleted = false;

  const subscription = agentIntentSignIntentJob({
    deviceConnectionResult: {
      dmk: {} as never,
      sessionId: "session-1",
      connectedDevice: { modelId: DeviceModelId.FLEX } as never,
      compatDeviceId: "compat-1",
      compatDeviceName: "Ledger Flex",
      compatDeviceWired: true,
    },
    deviceExtractedContext: {} as never,
    input: { derivationPath: EVM_PATH, signer, requests, submission },
    onResult: result => results.push(result),
  }).subscribe({
    next: state => states.push(state),
    error: e => {
      error = e;
    },
    complete: () => {
      isCompleted = true;
    },
  });

  return {
    states,
    results,
    subscription,
    isCompleted: () => isCompleted,
    getError: () => error,
  };
}

function retryRefusal(states: readonly AgentIntentSignIntentJobState[]) {
  const last = states.at(-1);
  if (last?.type !== "refused") throw new Error("The job is not refused");
  last.retry();
}

async function runPendingWork() {
  for (let i = 0; i <= BROADCAST_POLL_ATTEMPTS; i++) {
    await jest.advanceTimersByTimeAsync(BROADCAST_POLL_INTERVAL_MS);
  }
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("agentIntentSignIntentJob", () => {
  it("should sign the crafted bytes, submit with the craft revision and follow the broadcast", async () => {
    const signer = evmSigner();
    const requests = requestsMock({
      readStatus: jest.fn().mockResolvedValueOnce("broadcast").mockResolvedValue("success"),
    });

    const job = startJob(signer, requests);
    await runPendingWork();

    expect(job.states).toEqual([
      { type: "crafting" },
      { type: "signing", deviceModelId: DeviceModelId.FLEX, deviceName: "Ledger Flex" },
      { type: "submitting" },
      { type: "broadcasting" },
      { type: "submitted", transactionId: RECEIPT.transactionId, outcome: "success" },
    ]);
    const [, path, transaction] = signer.signTransaction.mock.calls[0];
    expect(path).toBe(EVM_PATH);
    expect(`0x${Buffer.from(transaction).toString("hex")}`).toBe(
      mockEvmAgentIntentCraft().rawTransaction,
    );
    expect(requests.submit).toHaveBeenCalledWith(
      EVM_SUBMITTED_SIGNATURE,
      1,
      expect.any(AbortSignal),
    );
    expect(requests.readStatus).toHaveBeenCalledTimes(2);
    expect(job.results).toEqual([
      { type: "submitted", transactionId: RECEIPT.transactionId, outcome: "success" },
    ]);
    expect(job.isCompleted()).toBe(true);
  });

  it("should report a pending outcome when the broadcast does not settle while polling", async () => {
    const requests = requestsMock({ readStatus: jest.fn().mockResolvedValue("broadcast") });

    const job = startJob(evmSigner(), requests);
    await runPendingWork();

    expect(requests.readStatus).toHaveBeenCalledTimes(BROADCAST_POLL_ATTEMPTS);
    expect(job.results).toEqual([
      { type: "submitted", transactionId: RECEIPT.transactionId, outcome: "pending" },
    ]);
  });

  it("should keep polling when reading the status fails", async () => {
    const requests = requestsMock({
      readStatus: jest
        .fn()
        .mockRejectedValueOnce(new AgentIntentRequestError({ kind: "network" }))
        .mockResolvedValue("failed"),
    });

    const job = startJob(evmSigner(), requests);
    await runPendingWork();

    expect(job.results).toEqual([
      { type: "submitted", transactionId: RECEIPT.transactionId, outcome: "failed" },
    ]);
  });

  it("should sign a Solana craft and submit the signature as hex", async () => {
    const signer = solanaSigner();
    const craft = mockSolanaAgentIntentCraft();
    const requests = requestsMock({ craft: jest.fn().mockResolvedValue(craft) });

    startJob(signer, requests);
    await runPendingWork();

    const [, , transaction] = signer.signTransaction.mock.calls[0];
    expect(Buffer.from(transaction).toString("base64")).toBe(craft.rawTransaction);
    expect(requests.submit).toHaveBeenCalledWith(
      SOLANA_SUBMITTED_SIGNATURE,
      1,
      expect.any(AbortSignal),
    );
  });

  it("should craft and sign again once when the Solana blockhash may have expired", async () => {
    const signer = solanaSigner(
      jest
        .fn()
        .mockImplementationOnce(async () => {
          jest.setSystemTime(Date.now() + SOLANA_CRAFT_LIFETIME_MS + 1);
          return SOLANA_SIGNATURE;
        })
        .mockResolvedValue(SOLANA_SIGNATURE),
    );
    const requests = requestsMock({
      craft: jest
        .fn()
        .mockResolvedValueOnce(mockSolanaAgentIntentCraft())
        .mockResolvedValue(mockSolanaAgentIntentCraft({ revision: 2 })),
    });

    startJob(signer, requests);
    await runPendingWork();

    expect(requests.craft).toHaveBeenCalledTimes(2);
    expect(signer.signTransaction).toHaveBeenCalledTimes(2);
    expect(requests.submit).toHaveBeenCalledTimes(1);
    expect(requests.submit).toHaveBeenCalledWith(
      SOLANA_SUBMITTED_SIGNATURE,
      2,
      expect.any(AbortSignal),
    );
  });

  it("should fail without submitting when the Solana signing is too slow again after a new craft", async () => {
    const signer = solanaSigner(
      jest.fn().mockImplementation(async () => {
        jest.setSystemTime(Date.now() + SOLANA_CRAFT_LIFETIME_MS + 1);
        return SOLANA_SIGNATURE;
      }),
    );
    const requests = requestsMock({
      craft: jest.fn().mockResolvedValue(mockSolanaAgentIntentCraft()),
    });

    const job = startJob(signer, requests);
    await runPendingWork();

    expect(requests.craft).toHaveBeenCalledTimes(2);
    expect(requests.submit).not.toHaveBeenCalled();
    expect(job.results).toEqual([
      {
        type: "failed",
        error: expect.objectContaining({ name: "AgentIntentCraftExpiredError" }),
        stage: "sign",
      },
    ]);
  });

  it.each<AgentIntentErrorType>(["stale_revision", "duplicate_event"])(
    "should craft again once when crafting answers %s",
    async type => {
      const requests = requestsMock({
        craft: jest
          .fn()
          .mockRejectedValueOnce(bffError(type))
          .mockResolvedValue(mockEvmAgentIntentCraft()),
      });

      const job = startJob(evmSigner(), requests);
      await runPendingWork();

      expect(requests.craft).toHaveBeenCalledTimes(2);
      expect(job.results[0]?.type).toBe("submitted");
    },
  );

  it("should craft, sign and submit again once when the submit answers stale_revision", async () => {
    const signer = evmSigner();
    const requests = requestsMock({
      craft: jest
        .fn()
        .mockResolvedValueOnce(mockEvmAgentIntentCraft())
        .mockResolvedValue(mockEvmAgentIntentCraft({ revision: 2 })),
      submit: jest
        .fn()
        .mockRejectedValueOnce(bffError("stale_revision"))
        .mockResolvedValue(RECEIPT),
    });

    const job = startJob(signer, requests);
    await runPendingWork();

    expect(signer.signTransaction).toHaveBeenCalledTimes(2);
    expect(requests.submit).toHaveBeenLastCalledWith(
      EVM_SUBMITTED_SIGNATURE,
      2,
      expect.any(AbortSignal),
    );
    expect(job.results[0]?.type).toBe("submitted");
  });

  it("should fail when the submit answers stale_revision twice", async () => {
    const error = bffError("stale_revision");
    const requests = requestsMock({ submit: jest.fn().mockRejectedValue(error) });

    const job = startJob(evmSigner(), requests);
    await runPendingWork();

    expect(requests.submit).toHaveBeenCalledTimes(2);
    expect(job.results).toEqual([{ type: "failed", error, stage: "submit" }]);
    expect(job.states.at(-1)).toEqual({ type: "error", error });
    expect(job.isCompleted()).toBe(true);
  });

  it("should end as a failed broadcast without retrying when the network refuses it", async () => {
    const requests = requestsMock({
      submit: jest.fn().mockRejectedValue(bffError("broadcast_rejected", 400)),
    });

    const job = startJob(evmSigner(), requests);
    await runPendingWork();

    expect(requests.craft).toHaveBeenCalledTimes(1);
    expect(job.results).toEqual([{ type: "submitted", outcome: "failed" }]);
    expect(job.states.at(-1)).toEqual({ type: "submitted", outcome: "failed" });
  });

  it.each([
    ["a gateway timeout", new AgentIntentRequestError({ kind: "http", status: 504 })],
    ["a network failure", new AgentIntentRequestError({ kind: "network" })],
  ])(
    "should follow the broadcast when the submit fails with %s but the BFF took the signature",
    async (_name, error) => {
      const requests = requestsMock({
        submit: jest.fn().mockRejectedValue(error),
        readStatus: jest.fn().mockResolvedValueOnce("signed").mockResolvedValue("success"),
      });

      const job = startJob(evmSigner(), requests);
      await runPendingWork();

      expect(requests.submit).toHaveBeenCalledTimes(1);
      expect(job.results).toEqual([{ type: "submitted", outcome: "success" }]);
    },
  );

  it("should fail with the submit error when the BFF did not take the signature", async () => {
    const error = new AgentIntentRequestError({ kind: "http", status: 502 });
    const requests = requestsMock({
      submit: jest.fn().mockRejectedValue(error),
      readStatus: jest.fn().mockResolvedValue("crafted"),
    });

    const job = startJob(evmSigner(), requests);
    await runPendingWork();

    expect(job.results).toEqual([{ type: "failed", error, stage: "submit" }]);
  });

  it("should not read the intent again when the BFF answered the submit with a client error", async () => {
    const requests = requestsMock({
      submit: jest.fn().mockRejectedValue(bffError("not_a_member", 403)),
    });

    const job = startJob(evmSigner(), requests);
    await runPendingWork();

    expect(requests.readStatus).not.toHaveBeenCalled();
    expect(job.results[0]?.type).toBe("failed");
  });

  it("should fail when the submit never answers", async () => {
    const requests = requestsMock({
      submit: jest.fn(() => new Promise(() => {})),
      readStatus: jest.fn().mockResolvedValue("crafted"),
    });

    const job = startJob(evmSigner(), requests);
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);

    expect(job.results[0]?.type).toBe("failed");
    expect(job.isCompleted()).toBe(true);
  });

  it("should keep polling when a status read never answers", async () => {
    const requests = requestsMock({ readStatus: jest.fn(() => new Promise(() => {})) });

    const job = startJob(evmSigner(), requests);
    for (let i = 0; i <= BROADCAST_POLL_ATTEMPTS; i++) {
      await jest.advanceTimersByTimeAsync(BROADCAST_POLL_INTERVAL_MS + REQUEST_TIMEOUT_MS);
    }

    expect(job.results).toEqual([
      { type: "submitted", transactionId: RECEIPT.transactionId, outcome: "pending" },
    ]);
  });

  it("should abort a status read that times out", async () => {
    const signals: AbortSignal[] = [];
    const requests = requestsMock({
      readStatus: jest.fn((signal: AbortSignal) => {
        signals.push(signal);
        return new Promise(() => {});
      }),
    });

    startJob(evmSigner(), requests);
    await jest.advanceTimersByTimeAsync(BROADCAST_POLL_INTERVAL_MS + REQUEST_TIMEOUT_MS);

    expect(signals).toHaveLength(1);
    expect(signals[0]?.aborted).toBe(true);
  });

  it("should resume the polling without signing again when restarted after the submit", async () => {
    const submission: AgentIntentSubmission = { current: null, inFlight: null };
    const requests = requestsMock({ readStatus: jest.fn().mockResolvedValue("broadcast") });
    const firstRun = startJob(evmSigner(), requests, submission);
    await jest.advanceTimersByTimeAsync(BROADCAST_POLL_INTERVAL_MS);
    firstRun.subscription.unsubscribe();

    const signer = evmSigner();
    const secondRequests = requestsMock({ readStatus: jest.fn().mockResolvedValue("success") });
    const secondRun = startJob(signer, secondRequests, submission);
    await runPendingWork();

    expect(signer.signTransaction).not.toHaveBeenCalled();
    expect(secondRequests.craft).not.toHaveBeenCalled();
    expect(secondRequests.submit).not.toHaveBeenCalled();
    expect(secondRun.results).toEqual([
      { type: "submitted", transactionId: RECEIPT.transactionId, outcome: "success" },
    ]);
  });

  it("should stay open after a refusal on the device, without a result or a submit", async () => {
    const requests = requestsMock();

    const job = startJob(
      evmSigner(jest.fn().mockRejectedValue(new UserRefusedOnDevice("refused"))),
      requests,
    );
    await runPendingWork();

    expect(requests.submit).not.toHaveBeenCalled();
    expect(job.results).toEqual([]);
    expect(job.states.at(-1)).toEqual({ type: "refused", retry: expect.any(Function) });
    expect(job.isCompleted()).toBe(false);
  });

  it("should craft and sign again when the user retries a refusal", async () => {
    const requests = requestsMock();
    const signTransaction = jest
      .fn()
      .mockRejectedValueOnce(new UserRefusedOnDevice("refused"))
      .mockResolvedValue(EVM_SIGNATURE);
    const job = startJob(evmSigner(signTransaction), requests);
    await runPendingWork();

    retryRefusal(job.states);
    await runPendingWork();

    expect(requests.craft).toHaveBeenCalledTimes(2);
    expect(requests.submit).toHaveBeenCalledTimes(1);
    expect(job.results).toEqual([expect.objectContaining({ type: "submitted" })]);
    expect(job.isCompleted()).toBe(true);
  });

  it("should sign once when the user taps retry twice", async () => {
    const requests = requestsMock();
    const signTransaction = jest
      .fn()
      .mockRejectedValueOnce(new UserRefusedOnDevice("refused"))
      .mockResolvedValue(EVM_SIGNATURE);
    const job = startJob(evmSigner(signTransaction), requests);
    await runPendingWork();
    const refused = [...job.states];

    retryRefusal(refused);
    retryRefusal(refused);
    await runPendingWork();

    expect(signTransaction).toHaveBeenCalledTimes(2);
    expect(requests.submit).toHaveBeenCalledTimes(1);
  });

  it("should not sign when a refusal is retried after the job is torn down", async () => {
    const requests = requestsMock();
    const job = startJob(
      evmSigner(jest.fn().mockRejectedValue(new UserRefusedOnDevice("refused"))),
      requests,
    );
    await runPendingWork();
    job.subscription.unsubscribe();

    retryRefusal(job.states);
    await runPendingWork();

    expect(requests.craft).toHaveBeenCalledTimes(1);
  });

  it("should turn a DMK error object into an Error named by its tag", async () => {
    const job = startJob(
      evmSigner(jest.fn().mockRejectedValue({ _tag: "EthAppCommandError" })),
      requestsMock(),
    );
    await runPendingWork();

    expect(job.results).toEqual([
      { type: "failed", error: new Error("EthAppCommandError"), stage: "sign" },
    ]);
  });

  it("should report the craft stage when crafting fails", async () => {
    const error = new AgentIntentRequestError({ kind: "network" });
    const signer = evmSigner();

    const job = startJob(signer, requestsMock({ craft: jest.fn().mockRejectedValue(error) }));
    await runPendingWork();

    expect(signer.signTransaction).not.toHaveBeenCalled();
    expect(job.results).toEqual([{ type: "failed", error, stage: "craft" }]);
  });

  it("should fail without signing when the craft is not for the signer's network", async () => {
    const signer = solanaSigner();

    const job = startJob(signer, requestsMock());
    await runPendingWork();

    expect(signer.signTransaction).not.toHaveBeenCalled();
    expect(job.results[0]?.type).toBe("failed");
  });

  it("should error the observable on a disconnection so the executor reconnects", async () => {
    const disconnection = { _tag: "DeviceDisconnectedWhileSendingError" };

    const job = startJob(evmSigner(jest.fn().mockRejectedValue(disconnection)), requestsMock());
    await runPendingWork();

    expect(job.getError()).toBe(disconnection);
    expect(job.results).toEqual([]);
  });

  it("should abort the signer and submit nothing when the job is torn down", async () => {
    let signal: AbortSignal | undefined;
    const requests = requestsMock();
    const job = startJob(
      evmSigner(
        jest.fn((_session, _path, _transaction, abortSignal: AbortSignal) => {
          signal = abortSignal;
          return new Promise(() => {});
        }),
      ),
      requests,
    );
    await runPendingWork();

    job.subscription.unsubscribe();

    expect(signal?.aborted).toBe(true);
    expect(requests.submit).not.toHaveBeenCalled();
    expect(job.results).toEqual([]);
  });

  it("should abort the craft request when the job is torn down", async () => {
    let craftSignal: AbortSignal | undefined;
    const signer = evmSigner();
    const job = startJob(
      signer,
      requestsMock({
        craft: jest.fn((signal: AbortSignal) => {
          craftSignal = signal;
          return new Promise(() => {});
        }),
      }),
    );
    await runPendingWork();

    job.subscription.unsubscribe();

    expect(craftSignal?.aborted).toBe(true);
    expect(signer.signTransaction).not.toHaveBeenCalled();
    expect(job.results).toEqual([]);
  });

  it("should keep the submit request running when the job is torn down", async () => {
    let submitSignal: AbortSignal | undefined;
    const job = startJob(
      evmSigner(),
      requestsMock({
        submit: jest.fn((_signature, _revision, signal: AbortSignal) => {
          submitSignal = signal;
          return new Promise(() => {});
        }),
      }),
    );
    await runPendingWork();

    job.subscription.unsubscribe();

    expect(submitSignal).toBeDefined();
    expect(submitSignal?.aborted).toBe(false);
  });

  describe("when the job restarts while the submit is still in flight", () => {
    function deferredSubmit() {
      let resolve: (receipt: typeof RECEIPT) => void = () => {};
      let reject: (error: unknown) => void = () => {};
      const submit = jest.fn(
        () =>
          new Promise<typeof RECEIPT>((res, rej) => {
            resolve = res;
            reject = rej;
          }),
      );
      return {
        submit,
        resolve: (receipt = RECEIPT) => resolve(receipt),
        reject: (e: unknown) => reject(e),
      };
    }

    async function startAndInterrupt(
      submission: AgentIntentSubmission,
      pending: ReturnType<typeof deferredSubmit>,
    ) {
      const signer = evmSigner();
      const first = startJob(signer, requestsMock({ submit: pending.submit }), submission);
      await jest.advanceTimersByTimeAsync(0);
      first.subscription.unsubscribe();
      return signer;
    }

    it("should follow the accepted submit without crafting or signing again", async () => {
      const submission: AgentIntentSubmission = { current: null, inFlight: null };
      const pending = deferredSubmit();
      const firstSigner = await startAndInterrupt(submission, pending);

      const secondRequests = requestsMock();
      const secondSigner = evmSigner();
      const second = startJob(secondSigner, secondRequests, submission);
      pending.resolve();
      await runPendingWork();

      expect(firstSigner.signTransaction).toHaveBeenCalledTimes(1);
      expect(secondSigner.signTransaction).not.toHaveBeenCalled();
      expect(secondRequests.craft).not.toHaveBeenCalled();
      expect(secondRequests.submit).not.toHaveBeenCalled();
      expect(second.results).toEqual([
        { type: "submitted", transactionId: RECEIPT.transactionId, outcome: "success" },
      ]);
    });

    it("should craft and sign again when the interrupted submit was not accepted", async () => {
      const submission: AgentIntentSubmission = { current: null, inFlight: null };
      const pending = deferredSubmit();
      await startAndInterrupt(submission, pending);

      const secondRequests = requestsMock();
      const second = startJob(evmSigner(), secondRequests, submission);
      pending.reject(bffError("not_a_member", 403));
      await runPendingWork();

      expect(secondRequests.craft).toHaveBeenCalledTimes(1);
      expect(secondRequests.submit).toHaveBeenCalledTimes(1);
      expect(second.results[0]?.type).toBe("submitted");
    });

    it("should follow the transaction when the interrupted submit failed before the restart but the BFF took the signature", async () => {
      const submission: AgentIntentSubmission = { current: null, inFlight: null };
      const pending = deferredSubmit();
      const firstRequests = requestsMock({
        submit: pending.submit,
        readStatus: jest.fn().mockResolvedValue("signed"),
      });
      const first = startJob(evmSigner(), firstRequests, submission);
      await jest.advanceTimersByTimeAsync(0);
      first.subscription.unsubscribe();
      pending.reject(new AgentIntentRequestError({ kind: "http", status: 504 }));
      await jest.advanceTimersByTimeAsync(0);

      const secondRequests = requestsMock();
      const secondSigner = evmSigner();
      const second = startJob(secondSigner, secondRequests, submission);
      await runPendingWork();

      expect(secondRequests.craft).not.toHaveBeenCalled();
      expect(secondSigner.signTransaction).not.toHaveBeenCalled();
      expect(second.results).toEqual([{ type: "submitted", outcome: "success" }]);
    });

    it("should follow the transaction when the interrupted submit fails after the restart but the BFF took the signature", async () => {
      const submission: AgentIntentSubmission = { current: null, inFlight: null };
      const pending = deferredSubmit();
      const firstRequests = requestsMock({
        submit: pending.submit,
        readStatus: jest.fn().mockResolvedValue("signed"),
      });
      const first = startJob(evmSigner(), firstRequests, submission);
      await jest.advanceTimersByTimeAsync(0);
      first.subscription.unsubscribe();

      const secondRequests = requestsMock();
      const secondSigner = evmSigner();
      const second = startJob(secondSigner, secondRequests, submission);
      pending.reject(new AgentIntentRequestError({ kind: "network" }));
      await runPendingWork();

      expect(secondRequests.craft).not.toHaveBeenCalled();
      expect(secondSigner.signTransaction).not.toHaveBeenCalled();
      expect(second.results).toEqual([{ type: "submitted", outcome: "success" }]);
    });

    it("should end as a failed broadcast when the network rejected the interrupted submit before the restart", async () => {
      const submission: AgentIntentSubmission = { current: null, inFlight: null };
      const pending = deferredSubmit();
      await startAndInterrupt(submission, pending);
      pending.reject(bffError("broadcast_rejected", 400));
      await jest.advanceTimersByTimeAsync(0);

      const secondRequests = requestsMock();
      const secondSigner = evmSigner();
      const second = startJob(secondSigner, secondRequests, submission);
      await runPendingWork();

      expect(secondRequests.craft).not.toHaveBeenCalled();
      expect(secondSigner.signTransaction).not.toHaveBeenCalled();
      expect(second.results).toEqual([{ type: "submitted", outcome: "failed" }]);
    });

    it("should end as a failed broadcast when the network rejects the interrupted submit after the restart", async () => {
      const submission: AgentIntentSubmission = { current: null, inFlight: null };
      const pending = deferredSubmit();
      await startAndInterrupt(submission, pending);

      const secondRequests = requestsMock();
      const second = startJob(evmSigner(), secondRequests, submission);
      pending.reject(bffError("broadcast_rejected", 400));
      await runPendingWork();

      expect(secondRequests.craft).not.toHaveBeenCalled();
      expect(second.results).toEqual([{ type: "submitted", outcome: "failed" }]);
    });
  });
});
