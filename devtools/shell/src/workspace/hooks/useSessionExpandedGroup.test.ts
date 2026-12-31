import { act, renderHook } from "@testing-library/react";
import { resetSessionExpandedGroup, useSessionExpandedGroup } from "./useSessionExpandedGroup";

afterEach(resetSessionExpandedGroup);

describe("useSessionExpandedGroup", () => {
  it("starts with every group collapsed", () => {
    const { result } = renderHook(() => useSessionExpandedGroup());
    expect(result.current[0]).toBeUndefined();
  });

  it("toggles a group open then closed", () => {
    const { result } = renderHook(() => useSessionExpandedGroup());
    act(() => result.current[1]("Configuration"));
    expect(result.current[0]).toBe("Configuration");
    act(() => result.current[1]("Configuration"));
    expect(result.current[0]).toBeUndefined();
  });

  it("closes the open group when another one opens", () => {
    const { result } = renderHook(() => useSessionExpandedGroup());
    act(() => result.current[1]("Configuration"));
    act(() => result.current[1]("APIs"));
    expect(result.current[0]).toBe("APIs");
  });

  it("expands a group without closing it when it is already open", () => {
    const { result } = renderHook(() => useSessionExpandedGroup());
    act(() => result.current[2]("APIs"));
    act(() => result.current[2]("APIs"));
    expect(result.current[0]).toBe("APIs");
  });
});
