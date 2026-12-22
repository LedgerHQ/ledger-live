import { act, renderHook } from "@testing-library/react";
import { STORAGE_KEY, readDevToolsState, serialize } from "../../utils/devToolsStorageUtils";
import { usePinnedTools } from "./usePinnedTools";

beforeEach(() => localStorage.clear());

describe("usePinnedTools", () => {
  it("has no pins when storage is empty", () => {
    const { result } = renderHook(() => usePinnedTools());
    expect(result.current.pinnedToolIds).toEqual([]);
  });

  it("loads data stored before pins existed", () => {
    localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: ["env"] }));
    const { result } = renderHook(() => usePinnedTools());
    expect(result.current.pinnedToolIds).toEqual([]);
  });

  it("pins tools in pin order, once each", () => {
    const { result } = renderHook(() => usePinnedTools());
    act(() => result.current.pin("env"));
    act(() => result.current.pin("feature-flags"));
    act(() => result.current.pin("env"));
    expect(result.current.pinnedToolIds).toEqual(["env", "feature-flags"]);
    expect(result.current.isPinned("env")).toBe(true);
    expect(result.current.isPinned("trustchain")).toBe(false);
  });

  it("unpins a tool", () => {
    const { result } = renderHook(() => usePinnedTools());
    act(() => result.current.pin("env"));
    act(() => result.current.unpin("env"));
    expect(result.current.pinnedToolIds).toEqual([]);
    expect(result.current.isPinned("env")).toBe(false);
  });

  it("keeps the pins after a reload, next to the recent tools", () => {
    localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: ["trustchain"] }));
    const first = renderHook(() => usePinnedTools());
    act(() => first.result.current.pin("env"));
    first.unmount();
    const { result } = renderHook(() => usePinnedTools());
    expect(result.current.pinnedToolIds).toEqual(["env"]);
    expect(readDevToolsState()).toEqual({ recentToolIds: ["trustchain"], pinnedToolIds: ["env"] });
  });

  it("toggles a pin on and off", () => {
    const { result } = renderHook(() => usePinnedTools());
    act(() => result.current.togglePin("env"));
    expect(result.current.isPinned("env")).toBe(true);
    act(() => result.current.togglePin("env"));
    expect(result.current.isPinned("env")).toBe(false);
  });
});
