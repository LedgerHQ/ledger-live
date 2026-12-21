import { act, renderHook } from "@testing-library/react";
import {
  STORAGE_KEY,
  readDevToolsState,
  serialize,
  updateDevToolsState,
} from "./devToolsStorageUtils";
import { pinnedToolIdsStore } from "./storedToolIds";

const append = (id: string) => pinnedToolIdsStore.change(ids => [...ids, id]);

beforeEach(() => localStorage.clear());

afterEach(() => jest.restoreAllMocks());

describe("pinnedToolIdsStore", () => {
  it("reads an empty list when nothing is stored", () => {
    expect(pinnedToolIdsStore.read()).toEqual([]);
  });

  it("writes its field and keeps the other ones", () => {
    localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: ["trustchain"] }));
    append("env");
    expect(readDevToolsState()).toEqual({ recentToolIds: ["trustchain"], pinnedToolIds: ["env"] });
  });

  it("does not write when the change keeps the same list", () => {
    pinnedToolIdsStore.change(ids => ids);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("shares the list between every component that reads it", () => {
    const sidebar = renderHook(() => pinnedToolIdsStore.useStoredToolIds());
    const pinButton = renderHook(() => pinnedToolIdsStore.useStoredToolIds());
    act(() => append("env"));
    expect(sidebar.result.current).toEqual(["env"]);
    expect(pinButton.result.current).toEqual(["env"]);
  });

  it("follows a change made in another tab", () => {
    const { result } = renderHook(() => pinnedToolIdsStore.useStoredToolIds());
    act(() => {
      localStorage.setItem(STORAGE_KEY, serialize({ pinnedToolIds: ["cloud-sync"] }));
      window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));
    });
    expect(result.current).toEqual(["cloud-sync"]);
  });

  it("keeps the same list while the stored state does not change", () => {
    const { result, rerender } = renderHook(() => pinnedToolIdsStore.useStoredToolIds());
    act(() => append("env"));
    const list = result.current;
    rerender();
    expect(result.current).toBe(list);
  });

  it("keeps the same list when another field of the stored state changes", () => {
    const { result, rerender } = renderHook(() => pinnedToolIdsStore.useStoredToolIds());
    act(() => append("env"));
    const list = result.current;
    act(() => {
      updateDevToolsState({ recentToolIds: ["trustchain"] });
    });
    rerender();
    expect(result.current).toBe(list);
  });

  it("keeps a change for the session when storage refuses to write it", () => {
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    const { result } = renderHook(() => pinnedToolIdsStore.useStoredToolIds());
    act(() => append("env"));
    expect(result.current).toEqual(["env"]);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
