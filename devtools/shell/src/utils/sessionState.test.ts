import { act, renderHook } from "@testing-library/react";
import { createSessionState } from "./sessionState";

const counter = createSessionState(0);

afterEach(counter.reset);

describe("createSessionState", () => {
  it("starts from the initial value", () => {
    const { result } = renderHook(() => counter.useSessionState());
    expect(result.current[0]).toBe(0);
  });

  it("changes the value and reads it back", () => {
    const { result } = renderHook(() => counter.useSessionState());
    act(() => result.current[1](3));
    expect(result.current[0]).toBe(3);
    expect(counter.read()).toBe(3);
  });

  it("keeps the value for the next component of the session", () => {
    const first = renderHook(() => counter.useSessionState());
    act(() => first.result.current[1](5));
    first.unmount();
    const { result } = renderHook(() => counter.useSessionState());
    expect(result.current[0]).toBe(5);
  });

  it("goes back to the initial value on reset", () => {
    const { result } = renderHook(() => counter.useSessionState());
    act(() => result.current[1](7));
    counter.reset();
    expect(counter.read()).toBe(0);
  });
});
