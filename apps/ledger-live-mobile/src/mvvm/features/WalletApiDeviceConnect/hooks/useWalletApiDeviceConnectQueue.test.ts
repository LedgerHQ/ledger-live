import { act, renderHook } from "@tests/test-renderer";
import type { DeviceConnectRequest } from "../components/DeviceConnectDrawer/types";
import { useWalletApiDeviceConnectQueue } from "./useWalletApiDeviceConnectQueue";

const firstRequest = {
  appName: "Ethereum",
  manifestId: "first",
  manifestName: "First",
  onSuccess: jest.fn(),
  onCancel: jest.fn(),
} as DeviceConnectRequest;

const secondRequest = {
  appName: "Bitcoin",
  manifestId: "second",
  manifestName: "Second",
  onSuccess: jest.fn(),
  onCancel: jest.fn(),
} as DeviceConnectRequest;

describe("useWalletApiDeviceConnectQueue", () => {
  it("returns null when no request is queued", () => {
    const { result } = renderHook(() => useWalletApiDeviceConnectQueue());

    expect(result.current.currentDeviceConnect).toBeNull();
  });

  it("keeps the current request mounted in closing state until dismissed, then advances FIFO", () => {
    const { result } = renderHook(() => useWalletApiDeviceConnectQueue());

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
    const { result } = renderHook(() => useWalletApiDeviceConnectQueue());

    act(() => {
      result.current.enqueueDeviceConnect(firstRequest);
      result.current.enqueueDeviceConnect(firstRequest);
    });

    const firstId = result.current.currentDeviceConnect?.id;
    act(() => result.current.dismissCurrentDeviceConnect());

    expect(result.current.currentDeviceConnect?.id).not.toBe(firstId);
  });

  it("does not drop the next request when an already dismissed callback runs again", () => {
    const { result } = renderHook(() => useWalletApiDeviceConnectQueue());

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
    const { result } = renderHook(() => useWalletApiDeviceConnectQueue());

    act(() => {
      result.current.enqueueDeviceConnect(firstRequest);
      result.current.enqueueDeviceConnect(secondRequest);
    });

    act(() => result.current.clearDeviceConnectRequests());

    expect(result.current.currentDeviceConnect).toBeNull();
  });
});
