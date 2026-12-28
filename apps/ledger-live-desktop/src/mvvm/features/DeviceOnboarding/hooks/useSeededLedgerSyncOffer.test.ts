import React from "react";
import { act, renderHook } from "tests/testSetup";
import type { LedgerSyncActivationStatus } from "./useLedgerSyncActivation";
import { useSeededLedgerSyncOffer } from "./useSeededLedgerSyncOffer";

const mockStart = jest.fn();
const onFinish = jest.fn();
const activationRunElement = React.createElement("div", { "data-testid": "activation-run" });

function renderOffer({
  isOffered = true,
  status = "idle",
}: { isOffered?: boolean; status?: LedgerSyncActivationStatus } = {}) {
  return renderHook(() =>
    useSeededLedgerSyncOffer({
      isOffered,
      onFinish,
      activation: { status, start: mockStart, activationRun: activationRunElement },
    }),
  ).result;
}

describe("useSeededLedgerSyncOffer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("opens the offer when the machine offers it", () => {
    const result = renderOffer();

    expect(result.current.isOpen).toBe(true);
    expect(result.current.phase).toBe("offer");
    expect(result.current.activationRun).toBe(activationRunElement);
  });

  it("stays closed, and runs no activation, while the machine does not offer it", () => {
    const result = renderOffer({ isOffered: false });

    expect(result.current.isOpen).toBe(false);
    expect(result.current.activationRun).toBeNull();
  });

  it.each(["onSkip", "onQuit", "onContinue"] as const)("finishes the funnel on %s", exit => {
    const result = renderOffer();

    act(() => result.current[exit]());

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("starts the activation on activate and does not finish the funnel", () => {
    const result = renderOffer();

    act(() => result.current.onActivate());

    expect(mockStart).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it.each<[LedgerSyncActivationStatus, string]>([
    ["running", "offer"],
    ["abandoned", "offer"],
    ["synchronizing", "synchronizing"],
    ["success", "success"],
  ])("shows the %s activation as the %s phase", (status, phase) => {
    expect(renderOffer({ status }).current.phase).toBe(phase);
  });
});
