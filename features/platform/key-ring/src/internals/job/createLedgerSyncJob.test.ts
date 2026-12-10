import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { TrustchainNotAllowed } from "@ledgerhq/ledger-key-ring-protocol/errors";
import { config, lastValueFrom, Observable, toArray, type Subscriber } from "rxjs";
import {
  createLedgerSyncResultOrder,
  type LedgerSyncResultOrder,
} from "../../intents/ledgerSyncResultOrder";
import type {
  LedgerSyncAwaitingDeviceConfirmationJobState,
  LedgerSyncCompletedJobState,
  LedgerSyncDeviceRejectedJobState,
  LedgerSyncJobState,
  LedgerSyncPendingJobState,
  LedgerSyncProcessingJobState,
} from "../../intents/jobState";
import { fakeKeyRingClient } from "../../testing";
import {
  completeJob,
  createDeviceCallbacks,
  createLedgerSyncJob,
  createLedgerSyncRunContext,
  deliverLateResult,
  failJob,
  handleCallError,
  isCurrentRun,
  settleResult,
  startRun,
  tryCreateSessionClient,
} from "./createLedgerSyncJob";
import {
  createDeferred,
  expectState,
  failedState,
  namedError,
  recordJob,
} from "./ledgerSyncJobTestKit";

const CONNECTION = {
  dmk: {} as never,
  sessionId: "session-1",
  connectedDevice: { modelId: DeviceModelId.NANO_X } as never,
  compatDeviceId: "compat-1",
  compatDeviceName: "Ledger Nano X",
  compatDeviceWired: true,
} satisfies DeviceConnectionResult;

const CLIENT = fakeKeyRingClient();

const PENDING: LedgerSyncPendingJobState = { type: "pending" };
const AWAITING: LedgerSyncAwaitingDeviceConfirmationJobState = {
  type: "awaiting-device-confirmation",
  deviceModelId: DeviceModelId.NANO_X,
  deviceName: "Ledger Nano X",
};
const PROCESSING: LedgerSyncProcessingJobState = { type: "processing" };
const COMPLETED: LedgerSyncCompletedJobState = { type: "completed" };

// A real subscriber whose notifications land in jest mocks.
function fakeSubscriber() {
  const observer = { next: jest.fn(), complete: jest.fn(), error: jest.fn() };
  let captured: Subscriber<LedgerSyncJobState> | undefined;
  new Observable<LedgerSyncJobState>(subscriber => {
    captured = subscriber;
  }).subscribe(observer);
  if (!captured) throw new Error("The observable did not hand over its subscriber");
  return { ...observer, asSubscriber: captured };
}

// Lets the job's promise handlers run after the test settled the device call.
const flushPromises = () => new Promise(resolve => setTimeout(resolve, 0));

function startJob(
  call: () => Promise<string>,
  onResult: (result: string) => void,
  resultOrder: LedgerSyncResultOrder = createLedgerSyncResultOrder(),
) {
  return recordJob(
    createLedgerSyncJob(call)({
      deviceConnectionResult: CONNECTION,
      deviceExtractedContext: {} as never,
      input: { client: CLIENT, resultOrder },
      onResult,
    }),
  );
}

describe("failJob", () => {
  it("should emit the mapped failure, then complete", () => {
    const subscriber = fakeSubscriber();
    const error = new TrustchainNotAllowed();

    failJob(subscriber.asSubscriber, error);

    expect(subscriber.next).toHaveBeenCalledWith(failedState("not-allowed", error));
    expect(subscriber.complete).toHaveBeenCalledTimes(1);
    expect(subscriber.next.mock.invocationCallOrder[0]).toBeLessThan(
      subscriber.complete.mock.invocationCallOrder[0],
    );
  });
});

describe("completeJob", () => {
  it("should report the result before emitting completed, then complete", () => {
    const subscriber = fakeSubscriber();
    const onResult = jest.fn();

    completeJob(subscriber.asSubscriber, onResult, "result");

    expect(onResult).toHaveBeenCalledWith("result");
    expect(subscriber.next).toHaveBeenCalledWith(COMPLETED);
    expect(subscriber.complete).toHaveBeenCalledTimes(1);
    expect(onResult.mock.invocationCallOrder[0]).toBeLessThan(
      subscriber.next.mock.invocationCallOrder[0],
    );
  });

  it("should error the observable when onResult throws, so the job still ends", () => {
    const subscriber = fakeSubscriber();
    const hostError = new Error("host failed");

    completeJob(
      subscriber.asSubscriber,
      () => {
        throw hostError;
      },
      "result",
    );

    expect(subscriber.error).toHaveBeenCalledWith(hostError);
    expect(subscriber.next).not.toHaveBeenCalled();
    expect(subscriber.complete).not.toHaveBeenCalled();
  });
});

describe("deliverLateResult", () => {
  it("should call onResult once with the result", () => {
    const onResult = jest.fn();

    deliverLateResult(onResult, "late result");

    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith("late result");
  });

  it("should log a throw from onResult instead of throwing", () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    const hostError = new Error("host failed");
    const onResult = jest.fn(() => {
      throw hostError;
    });

    try {
      expect(() => deliverLateResult(onResult, "late result")).not.toThrow();
      expect(onResult).toHaveBeenCalledTimes(1);
      expect(consoleError).toHaveBeenCalledTimes(1);
      expect(consoleError).toHaveBeenCalledWith(expect.any(String), hostError);
    } finally {
      consoleError.mockRestore();
    }
  });
});

describe("tryCreateSessionClient", () => {
  it("should return the client built for the session", () => {
    const subscriber = fakeSubscriber();
    const sessionClient = fakeKeyRingClient();
    const forDeviceSession = jest.fn(() => sessionClient);
    const appClient = fakeKeyRingClient({ forDeviceSession });

    expect(tryCreateSessionClient(appClient, CONNECTION, subscriber.asSubscriber)).toBe(
      sessionClient,
    );
    expect(forDeviceSession).toHaveBeenCalledWith({ dmk: CONNECTION.dmk, sessionId: "session-1" });
    expect(subscriber.next).not.toHaveBeenCalled();
  });

  it("should fail the job and return undefined when the client cannot be built", () => {
    const subscriber = fakeSubscriber();
    const error = new Error("no client");

    const client = tryCreateSessionClient(
      fakeKeyRingClient({
        forDeviceSession: () => {
          throw error;
        },
      }),
      CONNECTION,
      subscriber.asSubscriber,
    );

    expect(client).toBeUndefined();
    expect(subscriber.next).toHaveBeenCalledWith(failedState("unknown", error));
    expect(subscriber.complete).toHaveBeenCalledTimes(1);
  });
});

describe("createDeviceCallbacks", () => {
  it("should emit awaiting-device-confirmation with the device model and name on start", () => {
    const subscriber = fakeSubscriber();
    const callbacks = createDeviceCallbacks(subscriber.asSubscriber, CONNECTION, () => true);

    callbacks.onStartRequestUserInteraction?.();

    expect(subscriber.next).toHaveBeenCalledWith(AWAITING);
  });

  it("should emit processing on end", () => {
    const subscriber = fakeSubscriber();
    const callbacks = createDeviceCallbacks(subscriber.asSubscriber, CONNECTION, () => true);

    callbacks.onEndRequestUserInteraction?.();

    expect(subscriber.next).toHaveBeenCalledWith(PROCESSING);
  });

  it("should emit nothing once the run is no longer current", () => {
    const subscriber = fakeSubscriber();
    const callbacks = createDeviceCallbacks(subscriber.asSubscriber, CONNECTION, () => false);

    callbacks.onStartRequestUserInteraction?.();
    callbacks.onEndRequestUserInteraction?.();

    expect(subscriber.next).not.toHaveBeenCalled();
  });
});

describe("handleCallError", () => {
  it("should error the observable on a device disconnection", () => {
    const subscriber = fakeSubscriber();
    const disconnection = Object.assign(new Error("unplugged"), {
      _tag: "DeviceDisconnectedWhileSendingError",
    });

    handleCallError(subscriber.asSubscriber, disconnection, jest.fn());

    expect(subscriber.error).toHaveBeenCalledWith(disconnection);
    expect(subscriber.next).not.toHaveBeenCalled();
    expect(subscriber.complete).not.toHaveBeenCalled();
  });

  it("should emit device-rejected with the given retry on a refusal, without completing", () => {
    const subscriber = fakeSubscriber();
    const refusal = namedError("UserRefusedOnDevice");
    const retry = jest.fn();

    handleCallError(subscriber.asSubscriber, refusal, retry);

    const rejected: LedgerSyncDeviceRejectedJobState = {
      type: "device-rejected",
      error: refusal,
      retry,
    };
    expect(subscriber.next).toHaveBeenCalledWith(rejected);
    expect(subscriber.complete).not.toHaveBeenCalled();
    expect(retry).not.toHaveBeenCalled();
  });

  it("should fail the job on any other error", () => {
    const subscriber = fakeSubscriber();
    const error = new TrustchainNotAllowed();

    handleCallError(subscriber.asSubscriber, error, jest.fn());

    expect(subscriber.next).toHaveBeenCalledWith(failedState("not-allowed", error));
    expect(subscriber.complete).toHaveBeenCalledTimes(1);
    expect(subscriber.error).not.toHaveBeenCalled();
  });
});

function runContext(
  subscriber: Subscriber<LedgerSyncJobState>,
  onResult: (result: string) => void = jest.fn(),
  resultOrder: LedgerSyncResultOrder = createLedgerSyncResultOrder(),
) {
  return createLedgerSyncRunContext(
    subscriber,
    CLIENT,
    { client: CLIENT, resultOrder },
    onResult,
    CONNECTION,
  );
}

describe("createLedgerSyncRunContext", () => {
  it("should hold what the runs share, with no run started yet", () => {
    const subscriber = fakeSubscriber().asSubscriber;
    const onResult = jest.fn();
    const resultOrder = createLedgerSyncResultOrder();

    expect(runContext(subscriber, onResult, resultOrder)).toEqual({
      subscriber,
      client: CLIENT,
      input: { client: CLIENT, resultOrder },
      onResult,
      connection: CONNECTION,
      latestRunToken: 0,
    });
  });
});

describe("isCurrentRun", () => {
  it("should be true for the latest run token while the job is watched", () => {
    const context = runContext(fakeSubscriber().asSubscriber);
    context.latestRunToken = 2;

    expect(isCurrentRun(context, 2)).toBe(true);
  });

  it("should be false for an older run token", () => {
    const context = runContext(fakeSubscriber().asSubscriber);
    context.latestRunToken = 2;

    expect(isCurrentRun(context, 1)).toBe(false);
  });

  it("should be false once the subscriber closed", () => {
    const { asSubscriber } = fakeSubscriber();
    const context = runContext(asSubscriber);
    context.latestRunToken = 1;
    asSubscriber.unsubscribe();

    expect(isCurrentRun(context, 1)).toBe(false);
  });
});

describe("startRun", () => {
  it("should take a ticket, emit pending and settle the result of the call", async () => {
    const subscriber = fakeSubscriber();
    const onResult = jest.fn();
    const resultOrder = createLedgerSyncResultOrder();
    const take = jest.spyOn(resultOrder, "take");
    const context = runContext(subscriber.asSubscriber, onResult, resultOrder);

    startRun(context, () => Promise.resolve("result"));
    await flushPromises();

    expect(context.latestRunToken).toBe(1);
    expect(take).toHaveBeenCalledTimes(1);
    expect(subscriber.next.mock.calls).toEqual([[PENDING], [COMPLETED]]);
    expect(onResult).toHaveBeenCalledWith("result");
  });

  it("should start a new run, with a newer token, when the user retries after a refusal", async () => {
    const subscriber = fakeSubscriber();
    const call = jest
      .fn<Promise<string>, []>()
      .mockRejectedValueOnce(namedError("UserRefusedOnDevice"))
      .mockResolvedValueOnce("retried result");
    const onResult = jest.fn();
    const context = runContext(subscriber.asSubscriber, onResult);

    startRun(context, call);
    await flushPromises();
    const rejected = expectState(subscriber.next.mock.calls.at(-1)?.[0], "device-rejected");
    rejected.retry();
    await flushPromises();

    expect(context.latestRunToken).toBe(2);
    expect(call).toHaveBeenCalledTimes(2);
    expect(onResult).toHaveBeenCalledWith("retried result");
    expect(subscriber.next).toHaveBeenLastCalledWith(COMPLETED);
  });

  it("should not retry once a newer run started", async () => {
    const subscriber = fakeSubscriber();
    const call = jest
      .fn<Promise<string>, []>()
      .mockRejectedValueOnce(namedError("UserRefusedOnDevice"))
      .mockReturnValue(new Promise(() => {}));
    const context = runContext(subscriber.asSubscriber);

    startRun(context, call);
    await flushPromises();
    const rejected = expectState(subscriber.next.mock.calls.at(-1)?.[0], "device-rejected");
    rejected.retry();
    rejected.retry();

    expect(call).toHaveBeenCalledTimes(2);
  });

  it("should fail the job when the call fails", async () => {
    const subscriber = fakeSubscriber();
    const error = new TrustchainNotAllowed();

    startRun(runContext(subscriber.asSubscriber), () => Promise.reject(error));
    await flushPromises();

    expect(subscriber.next).toHaveBeenLastCalledWith(failedState("not-allowed", error));
    expect(subscriber.complete).toHaveBeenCalledTimes(1);
  });
});

describe("settleResult", () => {
  it("should complete the job with the result of the latest run, and mark it delivered", () => {
    const subscriber = fakeSubscriber();
    const onResult = jest.fn();
    const resultOrder = createLedgerSyncResultOrder();
    const markDelivered = jest.spyOn(resultOrder, "markDelivered");
    const context = runContext(subscriber.asSubscriber, onResult, resultOrder);
    context.latestRunToken = 3;

    settleResult(context, 7, 3, "result");

    expect(onResult).toHaveBeenCalledWith("result");
    expect(markDelivered).toHaveBeenCalledWith(7);
    expect(subscriber.next).toHaveBeenCalledWith(COMPLETED);
    expect(subscriber.complete).toHaveBeenCalledTimes(1);
  });

  it("should drop the result of a run a newer one replaced", () => {
    const subscriber = fakeSubscriber();
    const onResult = jest.fn();
    const resultOrder = createLedgerSyncResultOrder();
    const markDelivered = jest.spyOn(resultOrder, "markDelivered");
    const context = runContext(subscriber.asSubscriber, onResult, resultOrder);
    context.latestRunToken = 3;

    settleResult(context, 7, 2, "result");

    expect(onResult).not.toHaveBeenCalled();
    expect(markDelivered).not.toHaveBeenCalled();
    expect(subscriber.next).not.toHaveBeenCalled();
  });

  it("should deliver the result once unsubscribed, without emitting a state", () => {
    const subscriber = fakeSubscriber();
    const onResult = jest.fn();
    const resultOrder = createLedgerSyncResultOrder();
    const markDelivered = jest.spyOn(resultOrder, "markDelivered");
    const context = runContext(subscriber.asSubscriber, onResult, resultOrder);
    context.latestRunToken = 1;
    subscriber.asSubscriber.unsubscribe();

    settleResult(context, 1, 1, "late result");

    expect(onResult).toHaveBeenCalledWith("late result");
    expect(markDelivered).toHaveBeenCalledWith(1);
    expect(subscriber.next).not.toHaveBeenCalled();
  });

  it("should drop the late result once a newer ticket was delivered", () => {
    const subscriber = fakeSubscriber();
    const onResult = jest.fn();
    const resultOrder = createLedgerSyncResultOrder();
    const older = resultOrder.take();
    resultOrder.markDelivered(resultOrder.take());
    const context = runContext(subscriber.asSubscriber, onResult, resultOrder);
    context.latestRunToken = 1;
    subscriber.asSubscriber.unsubscribe();

    settleResult(context, older, 1, "late result");

    expect(onResult).not.toHaveBeenCalled();
  });
});

describe("createLedgerSyncJob", () => {
  it("should call the device call with the session client, the input and the callbacks", async () => {
    const call = jest.fn(async () => "result");
    const onResult = jest.fn();
    const input = {
      client: CLIENT,
      resultOrder: createLedgerSyncResultOrder(),
      value: 42,
    };

    const states = await lastValueFrom(
      createLedgerSyncJob(call)({
        deviceConnectionResult: CONNECTION,
        deviceExtractedContext: {} as never,
        input,
        onResult,
      }).pipe(toArray()),
    );

    expect(call).toHaveBeenCalledWith({
      client: CLIENT,
      input,
      callbacks: {
        onStartRequestUserInteraction: expect.any(Function),
        onEndRequestUserInteraction: expect.any(Function),
      },
    });
    expect(onResult).toHaveBeenCalledWith("result");
    expect(states).toEqual([PENDING, COMPLETED]);
  });

  describe("once the executor unsubscribed", () => {
    const onStoppedNotification = jest.fn();

    beforeEach(() => {
      config.onStoppedNotification = onStoppedNotification;
    });

    afterEach(() => {
      config.onStoppedNotification = null;
      onStoppedNotification.mockReset();
    });

    it("should still report the result of the latest run, without emitting a state", async () => {
      const device = createDeferred<string>();
      const onResult = jest.fn();
      const job = startJob(() => device.promise, onResult);

      job.subscription.unsubscribe();
      device.resolve("late result");
      await flushPromises();

      expect(onResult).toHaveBeenCalledTimes(1);
      expect(onResult).toHaveBeenCalledWith("late result");
      expect(job.states).toEqual([PENDING]);
      expect(onStoppedNotification).not.toHaveBeenCalled();
    });

    it("should report the result of the run a Retry started, and ignore a Retry once unsubscribed", async () => {
      const retried = createDeferred<string>();
      const call = jest
        .fn<Promise<string>, []>()
        .mockRejectedValueOnce(namedError("UserRefusedOnDevice"))
        .mockReturnValueOnce(retried.promise);
      const onResult = jest.fn();
      const job = startJob(call, onResult);

      const rejected = await job.waitFor("device-rejected");
      rejected.retry();
      job.subscription.unsubscribe();
      rejected.retry();
      retried.resolve("retried result");
      await flushPromises();

      expect(call).toHaveBeenCalledTimes(2);
      expect(onResult).toHaveBeenCalledTimes(1);
      expect(onResult).toHaveBeenCalledWith("retried result");
      expect(job.states).toEqual([PENDING, rejected, PENDING]);
    });

    it.each([
      ["a failure", new TrustchainNotAllowed()],
      ["a refusal", namedError("UserRefusedOnDevice")],
      [
        "a disconnection",
        Object.assign(new Error("unplugged"), { _tag: "DeviceDisconnectedWhileSendingError" }),
      ],
    ])("should ignore %s", async (_label, error) => {
      const device = createDeferred<string>();
      const onResult = jest.fn();
      const job = startJob(() => device.promise, onResult);

      job.subscription.unsubscribe();
      device.reject(error);
      await flushPromises();

      expect(onResult).not.toHaveBeenCalled();
      expect(job.states).toEqual([PENDING]);
      expect(onStoppedNotification).not.toHaveBeenCalled();
    });

    it("should not report a throw from onResult through the closed subscriber", async () => {
      const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
      const device = createDeferred<string>();
      const onResult = jest.fn(() => {
        throw new Error("host failed");
      });
      const job = startJob(() => device.promise, onResult);

      job.subscription.unsubscribe();
      device.resolve("late result");
      await flushPromises();

      expect(onResult).toHaveBeenCalledTimes(1);
      expect(job.states).toEqual([PENDING]);
      expect(onStoppedNotification).not.toHaveBeenCalled();
      expect(consoleError).toHaveBeenCalledTimes(1);
      consoleError.mockRestore();
    });

    it("should ignore the late result of a disconnected job once the job that replaced it delivered", async () => {
      const disconnectedDevice = createDeferred<string>();
      const onDisconnectedResult = jest.fn();
      const resultOrder = createLedgerSyncResultOrder();
      const disconnected = startJob(
        () => disconnectedDevice.promise,
        onDisconnectedResult,
        resultOrder,
      );
      disconnected.subscription.unsubscribe();

      const onReplacementResult = jest.fn();
      const replacement = startJob(
        () => Promise.resolve("newer result"),
        onReplacementResult,
        resultOrder,
      );
      await replacement.waitFor("completed");
      disconnectedDevice.resolve("older result");
      await flushPromises();

      expect(onReplacementResult).toHaveBeenCalledWith("newer result");
      expect(onDisconnectedResult).not.toHaveBeenCalled();
    });

    it("should keep the late result of a disconnected job when the job that replaced it has not delivered", async () => {
      const disconnectedDevice = createDeferred<string>();
      const onDisconnectedResult = jest.fn();
      const resultOrder = createLedgerSyncResultOrder();
      const disconnected = startJob(
        () => disconnectedDevice.promise,
        onDisconnectedResult,
        resultOrder,
      );
      disconnected.subscription.unsubscribe();

      const replacementDevice = createDeferred<string>();
      const onReplacementResult = jest.fn();
      const replacement = startJob(
        () => replacementDevice.promise,
        onReplacementResult,
        resultOrder,
      );
      disconnectedDevice.resolve("older result");
      await flushPromises();
      replacementDevice.resolve("newer result");
      await replacement.waitFor("completed");

      expect(onDisconnectedResult).toHaveBeenCalledWith("older result");
      expect(onReplacementResult).toHaveBeenCalledWith("newer result");
    });
  });
});
