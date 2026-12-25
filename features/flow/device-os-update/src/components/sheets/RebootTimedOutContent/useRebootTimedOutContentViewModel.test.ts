import { act, renderHook } from "../../../__tests__/render";
import { useRebootTimedOutContentViewModel } from "./useRebootTimedOutContentViewModel";

describe("useRebootTimedOutContentViewModel", () => {
  it("starts on the first page, with the first step lit", () => {
    const { result } = renderHook(() => useRebootTimedOutContentViewModel("stax"));

    expect(result.current.currentPage).toBe(1);
    expect(result.current.activeStep).toBe(1);
  });

  it.each([
    [2, 2],
    [3, 2],
  ])("is on page %i with step %i lit after a swipe", (page, step) => {
    const { result } = renderHook(() => useRebootTimedOutContentViewModel("stax"));

    act(() => result.current.onPageChange(page));

    expect(result.current.currentPage).toBe(page);
    expect(result.current.activeStep).toBe(step);
  });

  it.each([
    ["nanoX", "leftButton"],
    ["apex", "powerButton"],
    [null, "powerButton"],
  ] as const)("describes the restart button of a %s", (actionModelId, restartButton) => {
    const { result } = renderHook(() => useRebootTimedOutContentViewModel(actionModelId));

    expect(result.current.restartButton).toBe(restartButton);
  });
  it.each([
    ["nanoS", "unplugOnly"],
    ["nanoSP", "unplugOnly"],
    ["nanoX", "leftButton"],
    ["apex", "powerButton"],
    [null, "powerButton"],
  ] as const)("describes how to turn a %s off", (actionModelId, turnOff) => {
    const { result } = renderHook(() => useRebootTimedOutContentViewModel(actionModelId));

    expect(result.current.turnOff).toBe(turnOff);
  });
});
