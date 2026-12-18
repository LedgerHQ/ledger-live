import { act, renderHook } from "@testing-library/react";
import { useWorkspaceNavigation } from "./useWorkspaceNavigation";

describe("useWorkspaceNavigation", () => {
  it("starts with no tab open", () => {
    const { result } = renderHook(() => useWorkspaceNavigation());
    expect(result.current.tabs).toEqual([]);
    expect(result.current.active).toBeUndefined();
  });

  it("starts from a given state", () => {
    const { result } = renderHook(() => useWorkspaceNavigation({ tabs: ["a"], active: "a" }));
    expect(result.current.active).toBe("a");
  });

  it("runs the actions through the slice reducer", () => {
    const { result } = renderHook(() => useWorkspaceNavigation());
    act(() => result.current.open("a"));
    act(() => result.current.open("b", { split: true }));
    expect(result.current).toMatchObject({ tabs: ["a", "b"], active: "a", split: "b" });
    act(() => result.current.focus("b"));
    expect(result.current).toMatchObject({ active: "b", split: "a" });
    act(() => result.current.closeSplit());
    expect(result.current.split).toBeUndefined();
    act(() => result.current.toggleSplit());
    expect(result.current.split).toBe("a");
    act(() => result.current.close("b"));
    expect(result.current).toMatchObject({ tabs: ["a"], active: "a" });
  });

  it("keeps the same action functions across renders", () => {
    const { result, rerender } = renderHook(() => useWorkspaceNavigation());
    const { open } = result.current;
    rerender();
    expect(result.current.open).toBe(open);
  });
});
