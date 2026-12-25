import { lastValueFrom } from "rxjs";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { mockCryptoCurrency } from "@domain/entity-currency-crypto/schema.mock";
import { candidateOf } from "@features/platform-account-discovery/testing";
import type { ScannedAccount } from "@features/platform-account-discovery";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { createScanIntent } from "./createScanIntent";
import { createScanGate } from "./scanGate";

const reported: readonly ScannedAccount[] = [
  {
    accountUUID: computeAccountUUID(mockAddressAccountDescriptor({ key: "found" })),
    candidate: candidateOf(mockCryptoCurrency(), "native_segwit", 0),
    existence: { used: false },
  },
];

const setupError = new Error("setup");

function throwSetupError(): never {
  throw setupError;
}

function scanIntent(
  onFinished: (items: readonly ScannedAccount[], error?: unknown) => void,
  overrides: Partial<Parameters<typeof createScanIntent>[0]> = {},
) {
  return createScanIntent({
    currencyId: "bitcoin",
    rules: undefined,
    derive: () => () => {
      throw new Error("unused");
    },
    readExistence: () => () => {
      throw new Error("unused");
    },
    isHeld: () => false,
    dispatch: () => undefined,
    remembered: new Map(),
    isCurrent: () => true,
    onItems: () => undefined,
    onFinished,
    ...overrides,
  });
}

describe("the scan intent", () => {
  it("finishes from the reported accounts when the job completes", () => {
    const onFinished = jest.fn();
    const intent = scanIntent(onFinished);

    intent.onResult?.(reported);
    intent.onJobStateChanged?.({ type: "done", items: [] });

    expect(onFinished).not.toHaveBeenCalled();
    intent.onJobComplete?.();
    expect(onFinished).toHaveBeenCalledWith(reported, undefined);
  });

  it("starts deriving only once its gate is allowed", async () => {
    const derive = jest.fn(() => async () => null);
    const gate = createScanGate(() => null);
    const intent = scanIntent(jest.fn(), { derive, gate });

    const scan = lastValueFrom(intent.input.startScan({} as DeviceConnectionResult), {
      defaultValue: undefined,
    });
    await Promise.resolve();
    expect(derive).not.toHaveBeenCalled();

    gate.allow();
    await scan.catch(() => undefined);

    expect(derive).toHaveBeenCalledTimes(1);
  });

  it("reports the start of the discovery only once its gate is allowed", async () => {
    const onStarted = jest.fn();
    const gate = createScanGate(() => null);
    const intent = scanIntent(jest.fn(), { derive: () => async () => null, onStarted, gate });

    const scan = lastValueFrom(intent.input.startScan({} as DeviceConnectionResult), {
      defaultValue: undefined,
    });
    await Promise.resolve();
    expect(onStarted).not.toHaveBeenCalled();

    gate.allow();
    await scan.catch(() => undefined);

    expect(onStarted).toHaveBeenCalledTimes(1);
  });

  it("reports the start of the discovery at once without a gate", async () => {
    const onStarted = jest.fn();
    const intent = scanIntent(jest.fn(), { derive: () => async () => null, onStarted });

    await lastValueFrom(intent.input.startScan({} as DeviceConnectionResult), {
      defaultValue: undefined,
    }).catch(() => undefined);

    expect(onStarted).toHaveBeenCalledTimes(1);
  });

  it("keeps a discovery error until the job completes", async () => {
    const onFinished = jest.fn();
    const error = new Error("boom");
    const intent = scanIntent(onFinished, {
      derive: () => async () => {
        throw error;
      },
    });

    await lastValueFrom(intent.input.startScan({} as DeviceConnectionResult)).catch(
      () => undefined,
    );

    expect(onFinished).not.toHaveBeenCalled();
    intent.onJobComplete?.();
    expect(onFinished).toHaveBeenCalledWith([], error);
  });

  it.each([
    ["deriving", { derive: throwSetupError }],
    ["reading existence", { readExistence: throwSetupError }],
  ])("keeps an error thrown while %s is set up", async (_step, overrides) => {
    const onFinished = jest.fn();
    const intent = scanIntent(onFinished, overrides);

    await lastValueFrom(intent.input.startScan({} as DeviceConnectionResult)).catch(
      () => undefined,
    );

    intent.onJobComplete?.();
    expect(onFinished).toHaveBeenCalledWith([], setupError);
  });

  it("does not take the outcome from the job state", () => {
    const onFinished = jest.fn();
    const intent = scanIntent(onFinished);

    intent.onJobStateChanged?.({ type: "error", error: new Error("shown"), items: reported });
    intent.onJobComplete?.();

    expect(onFinished).toHaveBeenCalledWith([], undefined);
  });

  it("forgets an earlier discovery error when the scan restarts", async () => {
    const onFinished = jest.fn();
    let failing = true;
    const intent = scanIntent(onFinished, {
      derive: () => async () => {
        if (failing) throw new Error("boom");
        return null;
      },
    });

    await lastValueFrom(intent.input.startScan({} as DeviceConnectionResult)).catch(
      () => undefined,
    );
    failing = false;
    await lastValueFrom(intent.input.startScan({} as DeviceConnectionResult), {
      defaultValue: undefined,
    });
    intent.onJobComplete?.();

    expect(onFinished).toHaveBeenCalledWith([], undefined);
  });

  it("reports accounts while the scan is still running", () => {
    const onItems = jest.fn();
    const intent = scanIntent(() => undefined, { onItems });

    const stop = () => undefined;
    intent.onJobStateChanged?.({ type: "scanning", items: reported, stop });

    expect(onItems).toHaveBeenCalledWith(reported, stop);
  });

  it("does not register when the run is no longer current", () => {
    const dispatch = jest.fn();
    const intent = scanIntent(() => undefined, { dispatch, isCurrent: () => false });

    intent.input.startScan({} as DeviceConnectionResult).subscribe();

    expect(dispatch).not.toHaveBeenCalled();
  });

  it("keeps the scan open when the device disconnects", () => {
    const onFinished = jest.fn();
    const intent = scanIntent(onFinished);

    intent.onJobError?.({ _tag: "DisconnectError" });

    expect(onFinished).not.toHaveBeenCalled();
  });
});
