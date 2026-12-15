import { act, renderHook } from "@testing-library/react";
import { reconnectRetryDelayMs, useReconnectWhileDeviceOff } from "./useReconnectWhileDeviceOff";
import { reconnectTimeoutMs } from "./useSessionReconnect";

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

  it("should call connect every 2 s when no connection attempt is pending", () => {
    const { connect } = renderReconnect();

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs - 1));
    expect(connect).toHaveBeenCalledTimes(1);

    act(() => jest.advanceTimersByTime(1));
    expect(connect).toHaveBeenCalledTimes(2);

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs));
    expect(connect).toHaveBeenCalledTimes(3);
  });

  it("should not start a connection on going off while another one is pending", () => {
    const { connect, update } = renderReconnect({ connectionPending: true });

    expect(connect).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 2));
    expect(connect).not.toHaveBeenCalled();

    update({ connectionPending: false });
    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs));
    expect(connect).toHaveBeenCalledTimes(1);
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
    const { connect, result } = renderReconnect({ expectedDevice: null });

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 5));
    act(() => result.current.retry());

    expect(connect).not.toHaveBeenCalled();
  });

  it("should not restart a pending connection when the interval ticks", () => {
    const { connect, update } = renderReconnect();

    update({ connectionPending: true });
    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 2));
    expect(connect).toHaveBeenCalledTimes(1);

    update({ connectionPending: false });
    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs));
    expect(connect).toHaveBeenCalledTimes(2);
  });

  it("should only connect on manual retry when retries require user interaction", () => {
    const { connect, result } = renderReconnect({ requiresUserRetry: true });

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 2));
    expect(connect).not.toHaveBeenCalled();

    act(() => result.current.retry());
    expect(connect).toHaveBeenCalledTimes(1);
    expect(connect).toHaveBeenLastCalledWith(expectedDevice);

    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 2));
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("should not carry a manual retry into the next disconnect", () => {
    const { connect, result, update } = renderReconnect();

    act(() => result.current.retry());
    expect(connect).toHaveBeenCalledTimes(2);

    update({ deviceOff: false });
    update({ requiresUserRetry: true });
    expect(connect).toHaveBeenCalledTimes(2);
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

    act(() => result.current.retry());

    expect(connect).toHaveBeenCalledTimes(2);
    expect(connect).toHaveBeenLastCalledWith(expectedDevice);
  });

  it("should stop polling when the reconnect window expires and start a fresh window on retry", () => {
    const { connect, result } = renderReconnect();

    act(() => jest.advanceTimersByTime(reconnectTimeoutMs - 1));
    expect(result.current.timedOut).toBe(false);
    connect.mockClear();

    act(() => jest.advanceTimersByTime(1));
    expect(result.current.timedOut).toBe(true);
    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs));
    expect(connect).not.toHaveBeenCalled();

    act(() => result.current.retry());
    expect(result.current.timedOut).toBe(false);
    expect(connect).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs));
    expect(connect).toHaveBeenCalledTimes(2);
  });

  it("should clear the timeout when the device returns before dropping again", () => {
    const { result, update } = renderReconnect();

    act(() => jest.advanceTimersByTime(reconnectTimeoutMs));
    expect(result.current.timedOut).toBe(true);

    update({ deviceOff: false });
    update({ deviceOff: true });

    expect(result.current.timedOut).toBe(false);
  });

  it("should stop on unmount", () => {
    const { connect, unmount } = renderReconnect();

    unmount();
    act(() => jest.advanceTimersByTime(reconnectRetryDelayMs * 5));

    expect(connect).toHaveBeenCalledTimes(1);
  });
});
