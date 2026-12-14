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
    isReady: true,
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

  it("should open the confirmation of the deactivation", () => {
    const { dispatchStep } = setup({ intent: "deactivate", exitAction: "deactivate" });

    expect(dispatchStep).toHaveBeenCalledWith({ type: "selectExit", action: "deactivate" });
  });

  it("should not tell before the details are loaded", () => {
    const { onApplied, dispatchStep } = setup({ isReady: false, isSettled: false });

    expect(onApplied).not.toHaveBeenCalled();
    expect(dispatchStep).not.toHaveBeenCalled();
  });

  it("should open an exit the account allows before the sync is over", () => {
    const { dispatchStep, onApplied } = setup({ isSettled: false });

    expect(dispatchStep).toHaveBeenCalledWith({ type: "selectExit", action: "withdraw" });
    expect(onApplied).toHaveBeenCalledTimes(1);
  });

  it("should wait for the sync before it refuses an exit the account does not allow", () => {
    const { dispatchStep, onApplied, rerender, initialProps } = setup({
      exitAction: null,
      isSettled: false,
    });
    expect(onApplied).not.toHaveBeenCalled();

    rerender({ ...initialProps, exitAction: "withdraw", isSettled: false });

    expect(dispatchStep).toHaveBeenCalledWith({ type: "selectExit", action: "withdraw" });
  });

  it("should stay on the details once the sync ruled the exit out", () => {
    const { dispatchStep, onApplied, rerender, initialProps } = setup({
      exitAction: null,
      isSettled: false,
    });

    rerender({ ...initialProps, exitAction: null, isSettled: true });

    expect(onApplied).toHaveBeenCalledTimes(1);
    expect(dispatchStep).not.toHaveBeenCalled();
  });

  it("should stay on the details when the chain does not allow the exit", () => {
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

  it.each([undefined])("should do nothing without an intent: %p", intent => {
    const { dispatchStep } = setup({ intent });

    expect(dispatchStep).not.toHaveBeenCalled();
  });
});
