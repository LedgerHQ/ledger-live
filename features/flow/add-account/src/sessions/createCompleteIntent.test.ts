import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import type { AccountCompletionEvent } from "@features/platform-account-discovery/descriptor";
import { createCompleteIntent } from "./createCompleteIntent";

const completed: AccountCompletionEvent = {
  source: mockAddressAccountDescriptor({ key: "done" }),
  state: { type: "completed", context: { viewKey: "view-key-secret" } },
};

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
  it("finishes from the reported completion events when the job completes", () => {
    const onFinished = jest.fn();
    const onFailed = jest.fn();
    const intent = completeIntent(onFinished, onFailed);

    intent.onResult?.([completed]);
    intent.onJobStateChanged?.({ type: "done", items: [] });

    expect(onFinished).not.toHaveBeenCalled();
    intent.onJobComplete?.();
    expect(onFinished).toHaveBeenCalledWith([completed]);
    expect(onFailed).not.toHaveBeenCalled();
  });

  it("keeps a completion error until the job completes", () => {
    const onFinished = jest.fn();
    const onFailed = jest.fn();
    const intent = completeIntent(onFinished, onFailed);
    const error = new Error("boom");

    intent.onJobStateChanged?.({ type: "error", error, items: [completed] });

    expect(onFailed).not.toHaveBeenCalled();
    intent.onJobComplete?.();
    expect(onFailed).toHaveBeenCalledWith(error);
    expect(onFinished).not.toHaveBeenCalled();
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
