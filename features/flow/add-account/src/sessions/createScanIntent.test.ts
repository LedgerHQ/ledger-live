import { computeAccountUUID } from "@domain/entity-account/descriptor";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { mockCryptoCurrency } from "@domain/entity-currency-crypto/schema.mock";
import { candidateOf } from "@domain/entity-derivation";
import type { ScannedAccount } from "@features/platform-account-discovery";
import { createScanIntent } from "./createScanIntent";

const reported: readonly ScannedAccount[] = [
  {
    accountUUID: computeAccountUUID(mockAddressAccountDescriptor({ key: "found" })),
    candidate: candidateOf(mockCryptoCurrency(), "native_segwit", 0),
    status: { used: false, gate: null },
  },
];

function scanIntent(onFinished: (items: readonly ScannedAccount[], error?: unknown) => void) {
  return createScanIntent({
    currencyId: "bitcoin",
    rules: undefined,
    derive: () => () => {
      throw new Error("unused");
    },
    readStatus: () => () => {
      throw new Error("unused");
    },
    isHeld: () => false,
    dispatch: () => undefined,
    remembered: new Map(),
    onItems: () => undefined,
    onFinished,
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

  it("keeps a scan error until the job completes", () => {
    const onFinished = jest.fn();
    const intent = scanIntent(onFinished);
    const error = new Error("boom");

    intent.onJobStateChanged?.({ type: "error", error, items: reported });

    expect(onFinished).not.toHaveBeenCalled();
    intent.onJobComplete?.();
    expect(onFinished).toHaveBeenCalledWith([], error);
  });

  it("keeps the scan open when the device disconnects", () => {
    const onFinished = jest.fn();
    const intent = scanIntent(onFinished);

    intent.onJobError?.({ _tag: "DisconnectError" });

    expect(onFinished).not.toHaveBeenCalled();
  });
});
