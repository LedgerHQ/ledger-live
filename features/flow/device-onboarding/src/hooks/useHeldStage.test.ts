import { renderHook } from "@testing-library/react";
import type { SetupScreenStage } from "../screens/Setup/types";
import { useHeldStage } from "./useHeldStage";

const checksStage: SetupScreenStage = {
  kind: "checks",
  index: 0,
  total: 5,
  indicator: "loading",
};

const pinStage: SetupScreenStage = {
  kind: "pin",
  index: 2,
  total: 5,
  indicator: "none",
};

describe("useHeldStage", () => {
  it("should return and latch the fallback when holding with no prior stage", () => {
    let fallback: SetupScreenStage | null = checksStage;
    const { result, rerender } = renderHook(() => useHeldStage(null, true, fallback));

    expect(result.current).toEqual(checksStage);

    fallback = null;
    rerender();

    expect(result.current).toEqual(checksStage);
  });

  it("should keep the previously held stage instead of the fallback", () => {
    let stage: SetupScreenStage | null = pinStage;
    const { result, rerender } = renderHook(() => useHeldStage(stage, true, checksStage));

    expect(result.current).toEqual(pinStage);

    stage = null;
    rerender();

    expect(result.current).toEqual(pinStage);
  });

  it("should return null when not holding even if a fallback is provided", () => {
    const { result } = renderHook(() => useHeldStage(null, false, checksStage));

    expect(result.current).toBeNull();
  });
});
