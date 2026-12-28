import { renderHook } from "@testing-library/react";
import type { ToolId } from "@devtools/registry";
import { useDevToolsStorage } from "./useDevToolsStorage";
import { MAX_RECENT_TOOLS, STORAGE_KEY, serialize } from "../utils/devToolsStorageUtils";

beforeEach(() => {
  localStorage.clear();
});

describe("useDevToolsStorage", () => {
  const initialProps: { id: ToolId | undefined } = { id: undefined };

  it("returns empty recentToolIds when storage is empty", () => {
    const { result } = renderHook(() => useDevToolsStorage(undefined));
    expect(result.current.recentToolIds).toEqual([]);
  });

  it("reads recentToolIds from storage on the first render", () => {
    localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: ["tool-a", "tool-b"] }));
    const { result } = renderHook(() => useDevToolsStorage(undefined));
    expect(result.current.recentToolIds).toEqual(["tool-a", "tool-b"]);
  });

  it("ignores corrupted storage without throwing", () => {
    localStorage.setItem(STORAGE_KEY, "not-valid-json");
    const { result } = renderHook(() => useDevToolsStorage(undefined));
    expect(result.current.recentToolIds).toEqual([]);
  });

  it("prepends the tool that becomes active to recentToolIds", () => {
    const { result, rerender } = renderHook(({ id }) => useDevToolsStorage(id), { initialProps });
    rerender({ id: "feature-flags" });
    expect(result.current.recentToolIds).toEqual(["feature-flags"]);
  });

  it("moves an existing tool to the front instead of duplicating", () => {
    localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: ["tool-a", "tool-b"] }));
    const { result, rerender } = renderHook(({ id }) => useDevToolsStorage(id), { initialProps });
    rerender({ id: "tool-b" });
    expect(result.current.recentToolIds).toEqual(["tool-b", "tool-a"]);
  });

  it("writes recentToolIds to storage", () => {
    const { rerender } = renderHook(({ id }) => useDevToolsStorage(id), { initialProps });
    rerender({ id: "feature-flags" });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}")).toEqual({
      recentToolIds: ["feature-flags"],
    });
  });

  it("keeps the pinned tools when it writes the recent ones", () => {
    localStorage.setItem(STORAGE_KEY, serialize({ pinnedToolIds: ["env"] }));
    const { rerender } = renderHook(({ id }) => useDevToolsStorage(id), { initialProps });
    rerender({ id: "feature-flags" });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}")).toEqual({
      recentToolIds: ["feature-flags"],
      pinnedToolIds: ["env"],
    });
  });

  it("keeps the recent tools when no tool is active any more", () => {
    const { result, rerender } = renderHook(({ id }) => useDevToolsStorage(id), { initialProps });
    rerender({ id: "feature-flags" });
    rerender({ id: undefined });
    expect(result.current.recentToolIds).toEqual(["feature-flags"]);
  });

  it("caps recentToolIds at MAX_RECENT_TOOLS", () => {
    const ids = Array.from({ length: MAX_RECENT_TOOLS }, (_, i) => `tool-${i}`);
    localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: ids }));
    const { result, rerender } = renderHook(({ id }) => useDevToolsStorage(id), { initialProps });
    rerender({ id: "new-tool" });
    expect(result.current.recentToolIds).toHaveLength(MAX_RECENT_TOOLS);
    expect(result.current.recentToolIds[0]).toBe("new-tool");
  });
});
