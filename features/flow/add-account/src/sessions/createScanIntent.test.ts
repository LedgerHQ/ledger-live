import { createScanIntent } from "./createScanIntent";

function scanIntent(onFinished: (items: readonly unknown[], error?: unknown) => void) {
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
  it("finishes the scan when the job completes, not when it reports a result", () => {
    const onFinished = jest.fn();
    const intent = scanIntent(onFinished);

    intent.onJobStateChanged?.({ type: "done", items: [] });

    expect(onFinished).not.toHaveBeenCalled();
    intent.onJobComplete?.();
    expect(onFinished).toHaveBeenCalledWith([], undefined);
  });

  it("keeps the scan open when the device disconnects", () => {
    const onFinished = jest.fn();
    const intent = scanIntent(onFinished);

    intent.onJobError?.({ _tag: "DisconnectError" });

    expect(onFinished).not.toHaveBeenCalled();
  });
});
