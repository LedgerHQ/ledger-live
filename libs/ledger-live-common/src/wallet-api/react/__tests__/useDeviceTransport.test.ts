/**
 * @jest-environment jsdom
 */
import { renderHook, act } from "@testing-library/react";
import { Subject } from "rxjs";
import type { BidirectionalEvent } from "../../../hw/openTransportAsSubject";
import { useDeviceTransport } from "../useDeviceTransport";

const mockOpenTransportAsSubject = jest.fn();

jest.mock("../../../hw/openTransportAsSubject", () => ({
  __esModule: true,
  default: (...args: unknown[]) => mockOpenTransportAsSubject(...args),
}));

describe("useDeviceTransport", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("opens a transport on subscribe and clears the ref when it completes", () => {
    const subject$ = new Subject<BidirectionalEvent>();
    mockOpenTransportAsSubject.mockReturnValue(subject$);

    const { result } = renderHook(() => useDeviceTransport());

    act(() => {
      result.current.subscribe("device-1");
    });

    expect(mockOpenTransportAsSubject).toHaveBeenCalledWith({ deviceId: "device-1" });
    expect(result.current.ref.current).toBe(subject$);

    act(() => {
      result.current.close();
    });

    expect(result.current.ref.current).toBeUndefined();
  });

  it("clears the ref when the transport subject errors", () => {
    const subject$ = new Subject<BidirectionalEvent>();
    mockOpenTransportAsSubject.mockReturnValue(subject$);

    const { result } = renderHook(() => useDeviceTransport());

    act(() => {
      result.current.subscribe("device-1");
    });
    expect(result.current.ref.current).toBe(subject$);

    act(() => {
      subject$.error(new Error("usb disconnect"));
    });

    expect(result.current.ref.current).toBeUndefined();
  });

  it("rejects exchange when no transport is open", async () => {
    const { result } = renderHook(() => useDeviceTransport());

    await expect(result.current.exchange({ apduHex: "00", transportId: "1" })).rejects.toThrow(
      "No device transport",
    );
  });

  it("sends input-frame and resolves on device-response", async () => {
    const subject$ = new Subject<BidirectionalEvent>();
    mockOpenTransportAsSubject.mockReturnValue(subject$);

    const received: BidirectionalEvent[] = [];
    subject$.subscribe(event => received.push(event));

    const { result } = renderHook(() => useDeviceTransport());
    act(() => {
      result.current.subscribe("device-1");
    });

    const exchangePromise = result.current.exchange({ apduHex: "abcd", transportId: "1" });
    subject$.next({ type: "device-response", data: "9000" });

    await expect(exchangePromise).resolves.toBe("9000");
    expect(received).toContainEqual({ type: "input-frame", apduHex: "abcd" });
  });

  it("rejects exchange on an error event", async () => {
    const subject$ = new Subject<BidirectionalEvent>();
    mockOpenTransportAsSubject.mockReturnValue(subject$);

    const { result } = renderHook(() => useDeviceTransport());
    act(() => {
      result.current.subscribe("device-1");
    });

    const exchangePromise = result.current.exchange({ apduHex: "abcd", transportId: "1" });
    subject$.next({ type: "error", error: new Error("apdu failed") });

    await expect(exchangePromise).rejects.toThrow("apdu failed");
  });

  it("completes the active transport on unmount", () => {
    const subject$ = new Subject<BidirectionalEvent>();
    const completeSpy = jest.spyOn(subject$, "complete");
    mockOpenTransportAsSubject.mockReturnValue(subject$);

    const { result, unmount } = renderHook(() => useDeviceTransport());
    act(() => {
      result.current.subscribe("device-1");
    });

    unmount();

    expect(completeSpy).toHaveBeenCalledTimes(1);
    expect(result.current.ref.current).toBeUndefined();
  });
});
