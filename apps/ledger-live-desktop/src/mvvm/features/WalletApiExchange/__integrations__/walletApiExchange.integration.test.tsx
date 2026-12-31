import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { DisconnectedDeviceDuringOperation } from "@ledgerhq/hw-transport/errors";
import { CompleteExchangeError, toExchangeError } from "@ledgerhq/live-common/exchange/error";
import { NonceStepError } from "@ledgerhq/live-common/wallet-api/Exchange/SwapError";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";
import { act, render, renderHook, screen } from "tests/testSetup";
import { ExchangeDeviceDialog } from "../components/ExchangeDeviceDialog";
import { useExchangeDeviceExecutorViewModel } from "../components/ExchangeDeviceDialog/useExchangeDeviceDialogViewModel";
import { exchangeDeviceHooks } from "../exchangeHandlers";
import {
  deviceOwnership,
  DrawerClosedError,
  ExchangeDeviceBusy,
  type ExchangeDeviceSession,
} from "../session";
import { exchangeRequest, fromAccount, toAccount } from "../utils/exchangeRequest.mock";

const manifest = { id: "swap", name: "Swap" };
const device = { deviceId: "test", modelId: DeviceModelId.nanoX, deviceName: "Nano", wired: true };
const input = { appName: "Exchange", dependencies: ["Ethereum"], requireLatestFirmware: true };
const swap = { ...exchangeRequest(), refundAddress: "refund", payoutAddress: "payout" };
const start = {
  exchangeType: "SWAP" as const,
  provider: swap.provider,
  exchange: { fromAccount, toAccount },
};
const operation = { ...fromAccount.operations[0], hash: "hash" };
const signedOperation = { operation, signature: "signature" };

function current(store: ExchangeDeviceSession) {
  const session = store.getSnapshot();
  if (!session) throw new Error("Expected an exchange session");
  return session;
}

async function begin(controller = new AbortController()) {
  const prepare = jest.fn(async () => input);
  const store = deviceOwnership.claimExchange(controller.signal, manifest, prepare);
  const fallback = jest.fn();
  const hooks = exchangeDeviceHooks(store, fallback);
  const onSuccess = jest.fn();
  const onCancel = jest.fn();
  hooks["custom.exchange.start"]({
    exchangeParams: start,
    continuesOnDevice: true,
    onSuccess,
    onCancel,
  });
  await Promise.resolve();
  const { phase } = current(store);
  store.record(phase, { status: "started", nonce: "nonce", device, exchangeAppVersion: "3.1" });
  expect(onSuccess).not.toHaveBeenCalled();
  store.completePhase(phase);
  expect(onSuccess).toHaveBeenCalledWith(
    "nonce",
    device,
    expect.objectContaining({ exchangeAppVersion: "3.1" }),
  );
  expect(current(store).phase.step).toBe("awaiting-complete");
  return { store, hooks, controller, fallback, prepare };
}

afterEach(() => {
  const dialog = deviceOwnership.getSnapshot();
  if (dialog) deviceOwnership.dismiss(dialog);
});

describe("Wallet API exchange ownership", () => {
  it.each([
    [
      { failureType: "ConnectionError", countsAsFailure: true, subError: "USB unavailable" },
      "ConnectionError",
      "USB unavailable",
    ],
    [
      { failureType: "ConnectAppError", countsAsFailure: true },
      "ConnectAppError",
      "ConnectAppError",
    ],
    [
      { failureType: "UserRefusedOnDevice", countsAsFailure: false },
      "DrawerClosedError",
      "User closed the drawer",
    ],
    [null, "DrawerClosedError", "User closed the drawer"],
  ] as const)("reports a dismissed executor screen %j as %s", async (failure, name, message) => {
    const store = deviceOwnership.claimExchange(
      new AbortController().signal,
      manifest,
      async () => input,
    );
    const onCancel = jest.fn();
    store.start({ exchangeParams: start, continuesOnDevice: true, onSuccess: jest.fn(), onCancel });
    await Promise.resolve();
    const { result } = renderHook(() => useExchangeDeviceExecutorViewModel(store, current(store)));
    result.current.executor.onUserCancel(failure);
    result.current.executor.onUserCancel(null);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledWith(expect.objectContaining({ name, message }));
    expect(deviceOwnership.getSnapshot()).toBeNull();
  });

  it("shows the wrapped nonce error code and reference after the device failure", async () => {
    const store = deviceOwnership.claimExchange(
      new AbortController().signal,
      manifest,
      async () => input,
    );
    const fallback = jest.fn();
    const hooks = exchangeDeviceHooks(store, fallback);
    const onCancel = jest.fn();
    hooks["custom.exchange.start"]({
      exchangeParams: start,
      continuesOnDevice: true,
      onSuccess: jest.fn(),
      onCancel,
    });
    await Promise.resolve();
    const { phase } = current(store);
    const error = new Error("Nonce unavailable");
    store.record(phase, { status: "failed", error, device });
    store.completePhase(phase);
    expect(onCancel).toHaveBeenCalledWith(error, device);
    store.deviceDisconnected(current(store));
    const onSuccess = jest.fn();
    hooks["custom.exchange.error"]({
      error: new NonceStepError(error, "ref-123"),
      onSuccess,
      onCancel: jest.fn(),
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(fallback).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    render(<ExchangeDeviceDialog signal={store.signal} />);
    expect(screen.getByText("Code: swap001")).toBeVisible();
    expect(screen.getByText("Reference ID: ref-123")).toBeVisible();
  });

  it.each([
    toExchangeError({ _tag: "DeviceDisconnectedWhileSendingError" }),
    new DisconnectedDeviceDuringOperation(),
  ])("reconnects after a failed nonce job reports $name before DMK disconnects", async error => {
    const store = deviceOwnership.claimExchange(
      new AbortController().signal,
      manifest,
      async () => input,
    );
    const onSuccess = jest.fn();
    const onCancel = jest.fn();
    store.start({ exchangeParams: start, continuesOnDevice: true, onSuccess, onCancel });
    await Promise.resolve();
    const first = current(store);
    store.record(first.phase, { status: "failed", device, error });
    store.completePhase(first.phase);
    const retry = current(store);
    expect(retry.id).not.toBe(first.id);
    expect(retry.phase.step).toBe("start");
    store.deviceDisconnected(first);
    store.record(first.phase, { status: "started", nonce: "stale", device });
    store.completePhase(first.phase);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    store.record(retry.phase, { status: "started", nonce: "fresh", device });
    store.completePhase(retry.phase);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith("fresh", device, expect.any(Object));
    expect(current(store).phase.step).toBe("awaiting-complete");
  });

  it("does not restart a nonce job if the nonce arrived before the disconnect", async () => {
    const store = deviceOwnership.claimExchange(
      new AbortController().signal,
      manifest,
      async () => input,
    );
    const onSuccess = jest.fn();
    const onCancel = jest.fn();
    store.start({ exchangeParams: start, continuesOnDevice: true, onSuccess, onCancel });
    await Promise.resolve();
    const session = current(store);
    store.record(session.phase, { status: "started", nonce: "spent", device });
    store.deviceDisconnected(session);
    store.completePhase(session.phase);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledWith(expect.any(DisconnectedDeviceDuringOperation));
    expect(deviceOwnership.getSnapshot()).toBeNull();
  });

  it("keeps one executor through the payload wait and hands the original request to confirmation", async () => {
    const { signal } = new AbortController();
    const store = deviceOwnership.claimExchange(signal, manifest, async () => input);
    const hooks = exchangeDeviceHooks(store, jest.fn());
    const onCancel = jest.fn();
    const onSuccess = jest.fn();
    hooks["custom.exchange.start"]({
      exchangeParams: start,
      continuesOnDevice: true,
      onSuccess,
      onCancel,
    });
    await Promise.resolve();
    const { result, rerender } = renderHook(() =>
      useExchangeDeviceExecutorViewModel(store, current(store)),
    );
    const { job, executor } = result.current;
    if (job.step !== "start") throw new Error("Missing nonce job");
    job.intent.onResult?.({ status: "started", nonce: "first", device });
    expect(onSuccess).not.toHaveBeenCalled();
    executor.onIntentJobComplete();
    rerender();
    expect(result.current.job.intent).toBe(job.intent);
    hooks["custom.exchange.swap"]({ exchangeParams: swap, onSuccess, onCancel });
    rerender();
    expect(result.current.executor.deviceInitializationInput).toBe(
      executor.deviceInitializationInput,
    );
    expect(result.current.executor.intentComponentExtraProps.request).toBe(swap);
    expect(result.current.executor.sourceFlow).toBe("swap");
    expect(result.current.job.step).toBe("confirm");
    expect(result.current.job.intent.input).toMatchObject({
      provider: swap.provider,
      sponsored: true,
      transaction: swap.transaction,
    });
    executor.onIntentJobComplete();
    expect(current(store).phase.step).toBe("confirm");
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("keeps the original payload error visible after device disconnect", async () => {
    const { store, hooks, fallback } = await begin();
    const error = {
      name: "PayloadStepError",
      message: "Unavailable",
      cause: { swapCode: "swap002" },
    };
    const onSuccess = jest.fn();
    hooks["custom.exchange.error"]({ error, onSuccess, onCancel: jest.fn() });
    store.deviceDisconnected(current(store));
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(fallback).not.toHaveBeenCalled();
    expect(current(store).phase).toMatchObject({
      step: "error",
      details: { error },
      deviceDisconnected: true,
    });
  });

  it.each(["close", "abort", "disconnect"])(
    "rejects late payload and error after %s without disturbing the next request",
    async reason => {
      const a = await begin();
      if (reason === "disconnect") a.store.deviceDisconnected(current(a.store));
      else if (reason === "abort") a.controller.abort();
      else a.store.cancel();
      const b = await begin(reason === "abort" ? new AbortController() : a.controller);
      const pending = current(b.store);
      const onCancel = jest.fn();
      a.hooks["custom.exchange.swap"]({ exchangeParams: swap, onSuccess: jest.fn(), onCancel });
      expect(onCancel).toHaveBeenCalledWith(expect.any(DrawerClosedError));
      const dismiss = jest.fn();
      a.hooks["custom.exchange.error"]({
        error: undefined,
        onSuccess: jest.fn(),
        onCancel: dismiss,
      });
      expect(dismiss).toHaveBeenCalledTimes(1);
      expect(a.fallback).not.toHaveBeenCalled();
      expect(current(b.store)).toBe(pending);
    },
  );

  it("reserves the device through the payload wait and rejects other webviews", async () => {
    const a = await begin();
    expect(deviceOwnership.exchanging).toBe(true);
    expect(() => deviceOwnership.claimExchange(new AbortController().signal, manifest)).toThrow(
      ExchangeDeviceBusy,
    );
    expect(current(a.store).phase.step).toBe("awaiting-complete");
  });

  it("releases a pending session if preparation fails without presenting an error", async () => {
    const { store } = await begin();
    const error = new Error("Could not prepare");
    await expect(
      store.run(async () => {
        throw error;
      }),
    ).rejects.toBe(error);
    expect(deviceOwnership.getSnapshot()).toBeNull();
  });

  it("rejects an aborted opening and ignores its delayed initialization", async () => {
    const controller = new AbortController();
    const promise = Promise.resolve(input);
    const store = deviceOwnership.claimExchange(controller.signal, manifest, () => promise);
    const onCancel = jest.fn();
    store.start({ exchangeParams: start, continuesOnDevice: true, onCancel, onSuccess: jest.fn() });
    controller.abort();
    await promise;
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).toBeNull();
  });

  it("keeps the executor but renews the attempt and nonce on signature retry", async () => {
    const { store, hooks, prepare } = await begin();
    const original = current(store);
    const attempt = store.currentAttempt;
    const onCancel = jest.fn();
    hooks["custom.exchange.swap"]({
      exchangeParams: { ...swap, willRetryOnSignatureError: true },
      onSuccess: jest.fn(),
      onCancel,
    });
    const { phase } = current(store);
    expect(current(store).initializationInput).toBe(original.initializationInput);
    const error = new CompleteExchangeError(
      "CHECK_TRANSACTION_SIGNATURE",
      "signVerificationFail",
      "invalid",
    );
    store.record(phase, { status: "failed", error });
    store.completePhase(phase);
    expect(onCancel).toHaveBeenCalledWith(error);
    expect(current(store).phase.step).toBe("awaiting-complete");
    const onSuccess = jest.fn();
    const retry = hooks.createSwapAttempt?.();
    if (!retry) throw new Error("Expected attempt-bound hooks");
    retry["custom.exchange.start"]({
      exchangeParams: start,
      continuesOnDevice: true,
      onSuccess,
      onCancel,
    });
    await Promise.resolve();
    expect(store.owns(attempt)).toBe(false);
    expect(prepare).toHaveBeenCalledTimes(2);
    const next = current(store);
    expect(next.id).toBe(original.id);
    store.record(next.phase, { status: "started", nonce: "new", device });
    store.completePhase(next.phase);
    expect(onSuccess).toHaveBeenCalledWith("new", device, expect.any(Object));
    const rejectStale = jest.fn();
    hooks["custom.exchange.swap"]({ exchangeParams: swap, onSuccess, onCancel: rejectStale });
    expect(rejectStale).toHaveBeenCalledWith(expect.any(DrawerClosedError));
    expect(current(store).phase.step).toBe("awaiting-complete");
    retry["custom.exchange.swap"]({ exchangeParams: swap, onSuccess, onCancel });
    expect(current(store).phase.step).toBe("confirm");
  });

  it("shows a missing swap id before confirmation and never signs", async () => {
    const { store, hooks } = await begin();
    const onCancel = jest.fn();
    hooks["custom.exchange.swap"]({
      exchangeParams: { ...swap, swapId: undefined },
      onCancel,
      onSuccess: jest.fn(),
    });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(current(store).phase.step).toBe("error");
  });

  it.each([undefined, "", "  "])(
    "rejects a split Swap with id %p before preparing the device",
    async swapId => {
      const prepare = jest.fn(async () => input);
      const store = deviceOwnership.claimExchange(new AbortController().signal, manifest, prepare);
      const hooks = exchangeDeviceHooks(store, jest.fn());
      const onSuccess = jest.fn();
      const result = store.run(
        () =>
          new Promise((resolve, reject) => {
            hooks["custom.exchange.complete"]({
              exchangeParams: { ...swap, swapId },
              onSuccess: hash => {
                onSuccess(hash);
                resolve(hash);
              },
              onCancel: reject,
            });
          }),
      );
      await expect(result).rejects.toThrow("The swap has no swapId");
      expect(prepare).not.toHaveBeenCalled();
      expect(onSuccess).not.toHaveBeenCalled();
      expect(deviceOwnership.getSnapshot()).toBeNull();
    },
  );

  it("settles a submitted swap once after teardown without showing a result on another bridge", async () => {
    const { controller, hooks, store } = await begin();
    const onSuccess = jest.fn();
    const onCancel = jest.fn();
    hooks["custom.exchange.swap"]({ exchangeParams: swap, onSuccess, onCancel });
    const { phase } = current(store);
    store.record(phase, { status: "signed", signedOperation });
    store.completePhase(phase);
    const broadcast = current(store).phase;
    if (broadcast.step !== "broadcast") throw new Error("Missing broadcast");
    expect(store.startBroadcast(broadcast)).toBe(true);
    expect(store.startBroadcast(broadcast)).toBe(false);
    controller.abort();
    const b = await begin();
    store.broadcastSucceeded(broadcast, operation);
    store.broadcastFailed(broadcast, new Error("late"));
    expect(onSuccess).toHaveBeenCalledWith({ operationHash: operation.hash, swapId: swap.swapId });
    expect(onCancel).not.toHaveBeenCalled();
    expect(current(b.store).phase.step).toBe("awaiting-complete");
  });

  it.each(["SWAP", "SELL", "FUND"] as const)(
    "releases standalone %s start, then confirms in a separate session",
    async exchangeType => {
      const { signal } = new AbortController();
      const params = exchangeRequest(ExchangeType[exchangeType]);
      const first = deviceOwnership.claimExchange(signal, manifest, async () => input);
      const onSuccess = jest.fn();
      const onCancel = jest.fn();
      const exchangeParams =
        exchangeType === "SWAP"
          ? start
          : { exchangeType, provider: params.provider, exchange: params.exchange };
      exchangeDeviceHooks(first, jest.fn())["custom.exchange.start"]({
        exchangeParams,
        onSuccess,
        onCancel,
      });
      await Promise.resolve();
      const { phase } = current(first);
      first.record(phase, { status: "started", nonce: "one", device });
      first.completePhase(phase);
      expect(deviceOwnership.getSnapshot()).toBeNull();
      const second = deviceOwnership.claimExchange(signal, manifest, async () => input);
      exchangeDeviceHooks(second, jest.fn())["custom.exchange.complete"]({
        exchangeParams: exchangeType === "SWAP" ? swap : params,
        onSuccess,
        onCancel,
      });
      await Promise.resolve();
      const confirm = current(second).phase;
      expect(confirm.step).toBe("confirm");
      const error = new Error("refused");
      second.record(confirm, { status: "refused", error });
      second.completePhase(confirm);
      const refusal = current(second);
      expect(second.showError(new Error("late failure"))).toBe(true);
      expect(current(second)).toBe(refusal);
      expect(onCancel).not.toHaveBeenCalled();
      second.cancel();
      expect(onCancel).toHaveBeenCalledWith(error);
    },
  );

  it("only renders the result for the bridge that submitted the operation", async () => {
    const { store, controller, hooks } = await begin();
    hooks["custom.exchange.swap"]({
      exchangeParams: swap,
      onSuccess: jest.fn(),
      onCancel: jest.fn(),
    });
    const { phase } = current(store);
    store.record(phase, { status: "signed", signedOperation });
    store.completePhase(phase);
    const broadcast = current(store).phase;
    if (broadcast.step !== "broadcast") throw new Error("Missing broadcast");
    store.startBroadcast(broadcast);
    store.broadcastSucceeded(broadcast, operation);
    const { rerender } = render(<ExchangeDeviceDialog signal={new AbortController().signal} />);
    expect(screen.queryByTestId("swap-completed-message")).toBeNull();
    rerender(<ExchangeDeviceDialog signal={controller.signal} />);
    expect(await screen.findByTestId("swap-completed-message")).toBeVisible();
    act(() => controller.abort());
    expect(screen.queryByTestId("swap-completed-message")).toBeNull();
  });
});
