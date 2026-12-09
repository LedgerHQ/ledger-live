import { act, renderHook } from "@testing-library/react";
import { useDeviceConnectQueue } from "./useDeviceConnectQueue";

type TestRequest = {
  appName: string;
  manifestId: string;
};

const firstRequest: TestRequest = {
  appName: "Ethereum",
  manifestId: "first",
};

const secondRequest: TestRequest = {
  appName: "Bitcoin",
  manifestId: "second",
};

describe("useDeviceConnectQueue", () => {
  it("returns null when no request is queued", () => {
    const { result } = renderHook(() => useDeviceConnectQueue<TestRequest>());

    expect(result.current.currentDeviceConnect).toBeNull();
  });

  it("keeps the current request mounted in closing state until dismissed, then advances FIFO", () => {
    const { result } = renderHook(() => useDeviceConnectQueue<TestRequest>());

    act(() => {
      result.current.enqueueDeviceConnect(firstRequest);
      result.current.enqueueDeviceConnect(secondRequest);
    });

    expect(result.current.currentDeviceConnect?.request).toBe(firstRequest);
    expect(result.current.currentDeviceConnect?.isClosing).toBe(false);

    act(() => result.current.closeCurrentDeviceConnect());
    expect(result.current.currentDeviceConnect?.request).toBe(firstRequest);
    expect(result.current.currentDeviceConnect?.isClosing).toBe(true);

    act(() => result.current.dismissCurrentDeviceConnect());
    expect(result.current.currentDeviceConnect?.request).toBe(secondRequest);
    expect(result.current.currentDeviceConnect?.isClosing).toBe(false);

    act(() => result.current.closeCurrentDeviceConnect());
    act(() => result.current.dismissCurrentDeviceConnect());
    expect(result.current.currentDeviceConnect).toBeNull();
  });

  it("assigns a unique id to each enqueued request", () => {
    const { result } = renderHook(() => useDeviceConnectQueue<TestRequest>());

    act(() => {
      result.current.enqueueDeviceConnect(firstRequest);
      result.current.enqueueDeviceConnect(firstRequest);
    });

    const firstId = result.current.currentDeviceConnect?.id;
    act(() => result.current.dismissCurrentDeviceConnect());

    expect(result.current.currentDeviceConnect?.id).not.toBe(firstId);
  });

  it("does not drop the next request when an already dismissed callback runs again", () => {
    const { result } = renderHook(() => useDeviceConnectQueue<TestRequest>());

    act(() => {
      result.current.enqueueDeviceConnect(firstRequest);
      result.current.enqueueDeviceConnect(secondRequest);
    });

    const dismissFirst = result.current.dismissCurrentDeviceConnect;
    act(() => dismissFirst());
    act(() => dismissFirst());

    expect(result.current.currentDeviceConnect?.request).toBe(secondRequest);
  });

  it("drops all pending requests when cleared", () => {
    const { result } = renderHook(() => useDeviceConnectQueue<TestRequest>());

    act(() => {
      result.current.enqueueDeviceConnect(firstRequest);
      result.current.enqueueDeviceConnect(secondRequest);
    });

    act(() => result.current.clearDeviceConnectRequests());

    expect(result.current.currentDeviceConnect).toBeNull();
  });

  it("skips queued requests rejected by canActivate when advancing after dismissal", () => {
    const thirdRequest: TestRequest = {
      appName: "Solana",
      manifestId: "third",
    };
    const canActivate = jest.fn(
      (request: TestRequest) => request.manifestId !== secondRequest.manifestId,
    );
    const { result } = renderHook(() => useDeviceConnectQueue<TestRequest>({ canActivate }));

    act(() => {
      result.current.enqueueDeviceConnect(firstRequest);
      result.current.enqueueDeviceConnect(secondRequest);
      result.current.enqueueDeviceConnect(thirdRequest);
    });

    expect(canActivate).toHaveBeenCalledTimes(1);
    expect(canActivate).toHaveBeenLastCalledWith(firstRequest);
    expect(result.current.currentDeviceConnect?.request).toBe(firstRequest);

    act(() => result.current.dismissCurrentDeviceConnect());

    expect(canActivate).toHaveBeenCalledTimes(3);
    expect(canActivate).toHaveBeenNthCalledWith(2, secondRequest);
    expect(canActivate).toHaveBeenNthCalledWith(3, thirdRequest);
    expect(result.current.currentDeviceConnect?.request).toBe(thirdRequest);
  });

  it("does not enqueue when the queue is empty and canActivate returns false", () => {
    const canActivate = jest.fn(() => false);
    const { result } = renderHook(() => useDeviceConnectQueue<TestRequest>({ canActivate }));

    act(() => {
      result.current.enqueueDeviceConnect(firstRequest);
    });

    expect(canActivate).toHaveBeenCalledWith(firstRequest);
    expect(result.current.currentDeviceConnect).toBeNull();
  });
});
