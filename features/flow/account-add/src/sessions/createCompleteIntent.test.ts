import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { accountDescriptorKey } from "@domain/entity-account-descriptor";
import type {
  AccountCompletionEvent,
  CompletionStates,
} from "@features/platform-account-discovery/descriptor";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { EMPTY, of, throwError } from "rxjs";
import { createCompleteIntent } from "./createCompleteIntent";

const completed: AccountCompletionEvent = {
  source: mockAddressAccountDescriptor({ key: "done" }),
  state: { type: "completed", context: { viewKey: "view-key-secret" } },
};

const connection = {} as DeviceConnectionResult;

function completeIntent(
  onFinished: jest.Mock,
  onFailed: jest.Mock,
  complete: Parameters<typeof createCompleteIntent>[0]["complete"] = () => () => EMPTY,
  onProgress: jest.Mock = jest.fn(),
) {
  return createCompleteIntent({
    asked: [],
    states: { current: new Map() },
    complete,
    onProgress,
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

    expect(onFinished).not.toHaveBeenCalled();
    intent.onJobComplete?.();
    expect(onFinished).toHaveBeenCalledWith([completed]);
    expect(onFailed).not.toHaveBeenCalled();
  });

  it("keeps a completion error from the event stream until the job completes", () => {
    const onFinished = jest.fn();
    const onFailed = jest.fn();
    const error = new Error("boom");
    const intent = completeIntent(onFinished, onFailed, () => () => throwError(() => error));

    intent.input.startScan(connection).subscribe({ error: () => undefined });

    expect(onFailed).not.toHaveBeenCalled();
    intent.onJobComplete?.();
    expect(onFailed).toHaveBeenCalledWith(error);
    expect(onFinished).not.toHaveBeenCalled();
  });

  it("keeps an error thrown while the device step starts", () => {
    const onFailed = jest.fn();
    const error = new Error("cannot start");
    const intent = completeIntent(jest.fn(), onFailed, () => () => {
      throw error;
    });

    intent.input.startScan(connection).subscribe({ error: () => undefined });
    intent.onJobComplete?.();

    expect(onFailed).toHaveBeenCalledWith(error);
  });

  it("does not fail the job on a device disconnect from the event stream", () => {
    const onFinished = jest.fn();
    const onFailed = jest.fn();
    const intent = completeIntent(
      onFinished,
      onFailed,
      () => () => throwError(() => ({ _tag: "DisconnectError" })),
    );

    intent.input.startScan(connection).subscribe({ error: () => undefined });
    intent.onJobComplete?.();

    expect(onFailed).not.toHaveBeenCalled();
    expect(onFinished).toHaveBeenCalledWith([]);
  });

  it("forgets an error of an earlier run once the device asks again", () => {
    const onFinished = jest.fn();
    const onFailed = jest.fn();
    let attempt = 0;
    const intent = completeIntent(onFinished, onFailed, () => () => {
      attempt += 1;
      return attempt === 1 ? throwError(() => new Error("first")) : EMPTY;
    });

    intent.input.startScan(connection).subscribe({ error: () => undefined });
    intent.input.startScan(connection).subscribe();
    intent.onJobComplete?.();

    expect(onFailed).not.toHaveBeenCalled();
    expect(onFinished).toHaveBeenCalledWith([]);
  });

  it("reports each typed event as progress without reading the job state", () => {
    const descriptor = completed.source;
    const awaiting: AccountCompletionEvent = {
      source: descriptor,
      state: { type: "awaiting-approval" },
    };
    const onProgress = jest.fn();
    const intent = createCompleteIntent({
      asked: [descriptor],
      states: { current: new Map() },
      complete: () => () => of(awaiting, completed),
      onProgress,
      onFinished: jest.fn(),
      onFailed: jest.fn(),
    });

    intent.input.startScan(connection).subscribe();

    expect(onProgress).toHaveBeenNthCalledWith(1, [descriptor], [awaiting]);
    expect(onProgress).toHaveBeenNthCalledWith(2, [descriptor], [awaiting, completed]);
    expect(intent.onJobStateChanged).toBeUndefined();
  });

  it("asks the device only for the accounts that are not settled", () => {
    const settledDescriptor = mockAddressAccountDescriptor({ key: "settled" });
    const pending = mockAddressAccountDescriptor({ key: "pending" });
    const states: CompletionStates = new Map([
      [accountDescriptorKey(settledDescriptor), { type: "refused" }],
    ]);
    const request = jest.fn(() => EMPTY);
    const complete = jest.fn(() => request);
    const intent = createCompleteIntent({
      asked: [settledDescriptor, pending],
      states: { current: states },
      complete,
      onProgress: jest.fn(),
      onFinished: jest.fn(),
      onFailed: jest.fn(),
    });

    intent.input.startScan(connection).subscribe();

    expect(complete).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith([pending]);
  });

  it("stays on the approval when the device disconnects", () => {
    const onFinished = jest.fn();
    const onFailed = jest.fn();
    const intent = completeIntent(onFinished, onFailed);

    intent.onJobError?.({ _tag: "DisconnectError" });

    expect(onFailed).not.toHaveBeenCalled();
    expect(onFinished).not.toHaveBeenCalled();
  });

  it("fails the flow on a job error that is not a disconnect", () => {
    const onFailed = jest.fn();
    const intent = completeIntent(jest.fn(), onFailed);
    const error = new Error("device error");

    intent.onJobError?.(error);
    intent.onJobError?.(error);

    expect(onFailed).toHaveBeenCalledTimes(1);
    expect(onFailed).toHaveBeenCalledWith(error);
  });
});
