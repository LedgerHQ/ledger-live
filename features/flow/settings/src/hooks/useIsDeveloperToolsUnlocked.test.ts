import { act, renderHook } from "@testing-library/react";
import { lockDeveloperTools, unlockDeveloperTools } from "../state/developerToolsAccess";
import { useIsDeveloperToolsUnlocked } from "./useIsDeveloperToolsUnlocked";

afterEach(() => {
  act(() => lockDeveloperTools());
});

describe("useIsDeveloperToolsUnlocked", () => {
  it("starts locked", () => {
    const { result } = renderHook(() => useIsDeveloperToolsUnlocked());

    expect(result.current).toBe(false);
  });

  it("unlocks every subscriber at once", () => {
    const first = renderHook(() => useIsDeveloperToolsUnlocked());
    const second = renderHook(() => useIsDeveloperToolsUnlocked());

    act(() => unlockDeveloperTools());

    expect(first.result.current).toBe(true);
    expect(second.result.current).toBe(true);
  });

  it("stays unlocked after the subscriber unmounts and a new one mounts", () => {
    const { unmount } = renderHook(() => useIsDeveloperToolsUnlocked());
    act(() => unlockDeveloperTools());
    unmount();

    const { result } = renderHook(() => useIsDeveloperToolsUnlocked());

    expect(result.current).toBe(true);
  });

  it("locks again", () => {
    const { result } = renderHook(() => useIsDeveloperToolsUnlocked());
    act(() => unlockDeveloperTools());

    act(() => lockDeveloperTools());

    expect(result.current).toBe(false);
  });
});
