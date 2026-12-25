import { act, renderHook } from "@testing-library/react";
import {
  MAX_RECENT_TOOLS,
  STORAGE_KEY,
  readDevToolsState,
  serialize,
} from "../../utils/devToolsStorageUtils";
import { addRecentTool, useRecentTools } from "./useRecentTools";

beforeEach(() => localStorage.clear());

describe("useRecentTools and addRecentTool", () => {
  it("has no recent tool when storage is empty", () => {
    const { result } = renderHook(() => useRecentTools());
    expect(result.current.recentToolIds).toEqual([]);
  });

  it("reads the recent tools the embedded DevTools stored", () => {
    localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: ["env", "trustchain"] }));
    const { result } = renderHook(() => useRecentTools());
    expect(result.current.recentToolIds).toEqual(["env", "trustchain"]);
  });

  it("puts the tool opened last first, once", () => {
    const { result } = renderHook(() => useRecentTools());
    act(() => addRecentTool("env"));
    act(() => addRecentTool("trustchain"));
    act(() => addRecentTool("env"));
    expect(result.current.recentToolIds).toEqual(["env", "trustchain"]);
  });

  it(`keeps the last ${MAX_RECENT_TOOLS} tools only`, () => {
    const { result } = renderHook(() => useRecentTools());
    const opened = ["a", "b", "c", "d", "e"];
    for (const id of opened) act(() => addRecentTool(id));
    expect(result.current.recentToolIds).toEqual(["e", "d", "c", "b"]);
  });

  it("does not write again when the tool is already the most recent", () => {
    const { result } = renderHook(() => useRecentTools());
    act(() => addRecentTool("env"));
    const list = result.current.recentToolIds;
    const setItem = jest.spyOn(Storage.prototype, "setItem");
    act(() => addRecentTool("env"));
    expect(setItem).not.toHaveBeenCalled();
    expect(result.current.recentToolIds).toBe(list);
    setItem.mockRestore();
  });

  it("keeps the pins next to the recent tools", () => {
    localStorage.setItem(STORAGE_KEY, serialize({ pinnedToolIds: ["cloud-sync"] }));
    addRecentTool("env");
    expect(readDevToolsState()).toEqual({ pinnedToolIds: ["cloud-sync"], recentToolIds: ["env"] });
  });

  it("shares the recent tools between every caller", () => {
    const searchDialog = renderHook(() => useRecentTools());
    const sidebar = renderHook(() => useRecentTools());
    act(() => addRecentTool("env"));
    expect(searchDialog.result.current.recentToolIds).toEqual(["env"]);
    expect(sidebar.result.current.recentToolIds).toEqual(["env"]);
  });
});
