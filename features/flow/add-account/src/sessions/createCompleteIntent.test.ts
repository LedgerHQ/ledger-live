import { createCompleteIntent } from "./createCompleteIntent";

function completeIntent(onFinished: jest.Mock, onFailed: jest.Mock) {
  return createCompleteIntent({
    asked: [],
    states: { current: new Map() },
    complete: () => () => {
      throw new Error("unused");
    },
    onProgress: () => undefined,
    onFinished,
    onFailed,
  });
}

describe("the completion intent", () => {
  it("adds the accounts when the job completes, not when it reports a result", () => {
    const onFinished = jest.fn();
    const onFailed = jest.fn();
    const intent = completeIntent(onFinished, onFailed);

    intent.onJobStateChanged?.({ type: "done", items: [] });

    expect(onFinished).not.toHaveBeenCalled();
    intent.onJobComplete?.();
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(onFailed).not.toHaveBeenCalled();
  });

  it("stays on the approval when the device disconnects", () => {
    const onFinished = jest.fn();
    const onFailed = jest.fn();
    const intent = completeIntent(onFinished, onFailed);

    intent.onJobError?.({ _tag: "DisconnectError" });

    expect(onFailed).not.toHaveBeenCalled();
    expect(onFinished).not.toHaveBeenCalled();
  });
});
