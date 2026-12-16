import { act, renderHook } from "@testing-library/react";
import { useNow } from "./useNow";

describe("useNow", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-01-01T12:00:00Z") });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("starts at the current time", () => {
    const { result } = renderHook(() => useNow(true, 60_000));

    expect(result.current).toBe(new Date("2026-01-01T12:00:00Z").getTime());
  });

  it("follows the clock at each interval while active", () => {
    const { result } = renderHook(() => useNow(true, 60_000));

    act(() => {
      jest.advanceTimersByTime(3 * 60_000);
    });

    expect(result.current).toBe(new Date("2026-01-01T12:03:00Z").getTime());
  });

  it("is up to date as soon as it becomes active, before the first interval", () => {
    const { result, rerender } = renderHook(({ isActive }) => useNow(isActive, 60_000), {
      initialProps: { isActive: false },
    });

    act(() => {
      jest.setSystemTime(new Date("2026-01-01T14:00:00Z"));
    });
    rerender({ isActive: true });

    expect(result.current).toBe(new Date("2026-01-01T14:00:00Z").getTime());
  });

  it("does not run a timer while inactive", () => {
    renderHook(() => useNow(false, 60_000));

    expect(jest.getTimerCount()).toBe(0);
  });

  it("stops its timer on unmount", () => {
    const { unmount } = renderHook(() => useNow(true, 60_000));

    unmount();

    expect(jest.getTimerCount()).toBe(0);
  });
});
