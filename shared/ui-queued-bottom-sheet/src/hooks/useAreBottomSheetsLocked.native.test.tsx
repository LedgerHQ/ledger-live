import React from "react";
import { renderHook } from "@testing-library/react-native";
import { defaultQueuedBottomSheetAdapters, type QueuedBottomSheetAdapters } from "../adapters";
import { QueuedBottomSheetsProvider } from "../components/QueuedBottomSheetsProvider";
import { useAreBottomSheetsLocked } from "./useAreBottomSheetsLocked";

function wrapperOf(adapters?: QueuedBottomSheetAdapters) {
  return ({ children }: { children: React.ReactNode }) => (
    <QueuedBottomSheetsProvider adapters={adapters}>{children}</QueuedBottomSheetsProvider>
  );
}

describe("useAreBottomSheetsLocked", () => {
  it("should be false when the app injects no adapters", () => {
    const { result } = renderHook(() => useAreBottomSheetsLocked(), { wrapper: wrapperOf() });

    expect(result.current).toBe(false);
  });

  it("should follow the lock the app injects", () => {
    let isLocked = false;
    const adapters: QueuedBottomSheetAdapters = {
      ...defaultQueuedBottomSheetAdapters,
      useAreBottomSheetsLocked: () => isLocked,
    };
    const { result, rerender } = renderHook(() => useAreBottomSheetsLocked(), {
      wrapper: wrapperOf(adapters),
    });
    expect(result.current).toBe(false);

    isLocked = true;
    rerender({});

    expect(result.current).toBe(true);
  });
});
