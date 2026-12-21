import { act, renderHook } from "@testing-library/react";
import { STORAGE_KEY, readDevToolsState, serialize } from "../../utils/devToolsStorageUtils";
import { useWorkspaceNavigation } from "./useWorkspaceNavigation";

beforeEach(() => localStorage.clear());

const recentToolIds = () => readDevToolsState().recentToolIds;

describe("useWorkspaceNavigation", () => {
  describe("recent tools", () => {
    it("records each tool opened, most recent first", () => {
      const { result } = renderHook(() => useWorkspaceNavigation());
      act(() => result.current.open("a"));
      act(() => result.current.open("b"));
      expect(recentToolIds()).toEqual(["b", "a"]);
    });

    it("records a tool opened in split", () => {
      const { result } = renderHook(() => useWorkspaceNavigation());
      act(() => result.current.open("a"));
      act(() => result.current.open("b", { split: true }));
      expect(recentToolIds()).toEqual(["b", "a"]);
    });

    it("does not record a tab focused, a split toggled or a tool closed", () => {
      localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: ["c"] }));
      const { result } = renderHook(() =>
        useWorkspaceNavigation({ tabs: ["a", "b"], active: "a" }),
      );
      act(() => result.current.focus("b"));
      act(() => result.current.toggleSplit());
      act(() => result.current.close("a"));
      expect(recentToolIds()).toEqual(["c"]);
    });

    it("does not record the tabs it starts from", () => {
      renderHook(() => useWorkspaceNavigation({ tabs: ["a"], active: "a" }));
      expect(recentToolIds()).toBeUndefined();
    });
  });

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

  it("opens a tool in split, and records it as recent", () => {
    const { result } = renderHook(() => useWorkspaceNavigation());
    act(() => result.current.open("a"));
    act(() => result.current.openInSplit("b"));
    expect(result.current).toMatchObject({ tabs: ["a", "b"], active: "a", split: "b" });
    expect(recentToolIds()).toEqual(["b", "a"]);
  });

  it("keeps the same action functions across renders", () => {
    const { result, rerender } = renderHook(() => useWorkspaceNavigation());
    const { open, openInSplit } = result.current;
    rerender();
    expect(result.current.open).toBe(open);
    expect(result.current.openInSplit).toBe(openInSplit);
  });
});
