import { renderHook } from "@testing-library/react";
import type { StakePositionIntent } from "../types";
import type { StakePositionStep } from "./stakePositionStepReducer";
import { useStakePositionIntent } from "./useStakePositionIntent";

const DETAILS: StakePositionStep = { name: "details" };

type Args = Parameters<typeof useStakePositionIntent>[0];

function setup(overrides: Partial<Args> = {}) {
  const dispatchStep = jest.fn();
  const onApplied = jest.fn();
  const initialProps: Args = {
    intent: "withdraw" as StakePositionIntent,
    isSettled: true,
    exitAction: "withdraw",
    step: DETAILS,
    dispatchStep,
    onApplied,
    ...overrides,
  };
  const view = renderHook((props: Args) => useStakePositionIntent(props), { initialProps });
  return { dispatchStep, onApplied, initialProps, ...view };
}

describe("useStakePositionIntent", () => {
  it("should open the confirmation of the withdrawal", () => {
    const { dispatchStep } = setup();

    expect(dispatchStep).toHaveBeenCalledWith({ type: "selectExit", action: "withdraw" });
  });

  it("should tell once that the intent was applied, even when the chain does not allow it", () => {
    const { onApplied, rerender, initialProps } = setup({ exitAction: "deactivate" });
    expect(onApplied).toHaveBeenCalledTimes(1);

    rerender({ ...initialProps, exitAction: "withdraw" });

    expect(onApplied).toHaveBeenCalledTimes(1);
  });

  it("should not tell before the position is settled", () => {
    const { onApplied } = setup({ isSettled: false });

    expect(onApplied).not.toHaveBeenCalled();
  });

  it("should wait until the position is settled", () => {
    const { dispatchStep, rerender, initialProps } = setup({ isSettled: false });
    expect(dispatchStep).not.toHaveBeenCalled();

    rerender({ ...initialProps, isSettled: true });

    expect(dispatchStep).toHaveBeenCalledTimes(1);
  });

  it("should stay on the details when the chain does not allow the withdrawal", () => {
    const { dispatchStep, rerender, initialProps } = setup({ exitAction: "deactivate" });

    rerender({ ...initialProps, exitAction: "withdraw" });

    expect(dispatchStep).not.toHaveBeenCalled();
  });

  it("should not open the confirmation again once the user went back", () => {
    const { dispatchStep, rerender, initialProps } = setup();
    expect(dispatchStep).toHaveBeenCalledTimes(1);

    rerender({ ...initialProps, step: { name: "confirm", action: "withdraw" } });
    rerender({ ...initialProps, step: DETAILS });

    expect(dispatchStep).toHaveBeenCalledTimes(1);
  });

  it.each([undefined])("should do nothing without the withdraw intent: %p", intent => {
    const { dispatchStep } = setup({ intent });

    expect(dispatchStep).not.toHaveBeenCalled();
  });
});
