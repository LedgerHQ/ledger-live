import { act, renderHook } from "@testing-library/react";
import { reconnectRetryDelayMs, useReconnectWhileDeviceOff } from "./useReconnectWhileDeviceOff";

type TestDevice = { deviceId: string };
type Input = Parameters<typeof useReconnectWhileDeviceOff<TestDevice>>[0];

const expectedDevice: TestDevice = { deviceId: "device-1" };

function renderReconnect(initial: Partial<Input> = {}) {
  const connect = jest.fn<void, [TestDevice]>();
  const input: Input = { deviceOff: true, expectedDevice, connect, ...initial };
  const hook = renderHook((props: Input) => useReconnectWhileDeviceOff(props), {
    initialProps: input,
  });
  const update = (next: Partial<Input>) => hook.rerender({ ...input, ...next });
  return { ...hook, connect, update };
}

describe("useReconnectWhileDeviceOff", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should reconnect at once when the device is off", () => {
    const { connect } = renderReconnect();

    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("should call connect every 2 s without waiting for the previous call, so connect must be idempotent", () => {
    const { connect } = renderReconnect();

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs - 1));
    expect(connect).toHaveBeenCalledTimes(1);

    act(() => jest.advanceTimersByTime(1));
    expect(connect).toHaveBeenCalledTimes(2);

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs));
    expect(connect).toHaveBeenCalledTimes(3);
  });

  it("should only connect to the expected device it was given", () => {
    const { connect } = renderReconnect();

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 2));

    expect(connect).toHaveBeenCalledTimes(3);
    for (const [target] of connect.mock.calls) expect(target).toBe(expectedDevice);
  });

  it("should not connect while the device is on", () => {
    const { connect } = renderReconnect({ deviceOff: false });

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 5));

    expect(connect).not.toHaveBeenCalled();
  });

  it("should not connect without an expected device", () => {
    const { connect } = renderReconnect({ expectedDevice: null });

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 5));

    expect(connect).not.toHaveBeenCalled();
  });

  it("should stop as soon as the device is back", () => {
    const { connect, update } = renderReconnect();

    update({ deviceOff: false });
    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 5));

    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("should start again when the device goes off a second time", () => {
    const { connect, update } = renderReconnect();

    update({ deviceOff: false });
    update({ deviceOff: true });

    expect(connect).toHaveBeenCalledTimes(2);
  });

  it("should keep its pace when only the connect function changes", () => {
    const { connect, update } = renderReconnect();
    const nextConnect = jest.fn<void, [TestDevice]>();

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs - 1));
    update({ connect: nextConnect });
    act(() => jest.advanceTimersByTime(1));

    expect(connect).toHaveBeenCalledTimes(1);
    expect(nextConnect).toHaveBeenCalledTimes(1);
  });

  it("should connect again at once when asked to", () => {
    const { connect, result } = renderReconnect();

    act(() => result.current.connect());

    expect(connect).toHaveBeenCalledTimes(2);
    expect(connect).toHaveBeenLastCalledWith(expectedDevice);
  });

  it("should report the session as dropped with no error while the device is off", () => {
    const { result, update } = renderReconnect();

    expect(result.current).toMatchObject({ dropped: true, error: null });

    update({ deviceOff: false });

    expect(result.current).toMatchObject({ dropped: false, error: null });
  });

  it("should stop on unmount", () => {
    const { connect, unmount } = renderReconnect();

    unmount();
    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 5));

    expect(connect).toHaveBeenCalledTimes(1);
  });
});
