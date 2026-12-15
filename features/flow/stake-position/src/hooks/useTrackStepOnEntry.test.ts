import { renderHook } from "@testing-library/react";
import type { StakePositionTrackedStep } from "../analytics/stakePositionEvents";
import { useTrackStepOnEntry } from "./useTrackStepOnEntry";

const DETAILS: StakePositionTrackedStep = { page: "details", positionStatus: "active" };
const CONFIRM: StakePositionTrackedStep = { page: "confirm", action: "deactivate" };

function setup(initial: StakePositionTrackedStep | null) {
  const trackStep = jest.fn();
  const hook = renderHook(({ step }) => useTrackStepOnEntry(step, trackStep), {
    initialProps: { step: initial },
  });
  return {
    trackStep,
    rerender: (step: StakePositionTrackedStep | null) => hook.rerender({ step }),
  };
}

describe("useTrackStepOnEntry", () => {
  it("should track the page it mounts on", () => {
    const { trackStep } = setup(DETAILS);

    expect(trackStep).toHaveBeenCalledTimes(1);
    expect(trackStep).toHaveBeenCalledWith(DETAILS);
  });

  it("should track nothing without a page", () => {
    const { trackStep } = setup(null);

    expect(trackStep).not.toHaveBeenCalled();
  });

  it("should not track a page again when the position it shows is updated", () => {
    const { trackStep, rerender } = setup(DETAILS);

    rerender({ page: "details", positionStatus: "deactivating" });

    expect(trackStep).toHaveBeenCalledTimes(1);
  });

  it("should track each page the user moves to", () => {
    const { trackStep, rerender } = setup(DETAILS);

    rerender(CONFIRM);

    expect(trackStep).toHaveBeenLastCalledWith(CONFIRM);
    expect(trackStep).toHaveBeenCalledTimes(2);
  });

  it("should track the same page again after a visit elsewhere", () => {
    const { trackStep, rerender } = setup(DETAILS);

    rerender(CONFIRM);
    rerender(DETAILS);

    expect(trackStep).toHaveBeenCalledTimes(3);
  });

  it("should track the same page again for another action", () => {
    const { trackStep, rerender } = setup(CONFIRM);

    rerender({ page: "confirm", action: "withdraw" });

    expect(trackStep).toHaveBeenCalledTimes(2);
  });
});
