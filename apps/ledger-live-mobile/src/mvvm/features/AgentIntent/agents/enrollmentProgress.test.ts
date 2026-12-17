import { createEnrollmentProgress } from "./enrollmentProgress";

function setup() {
  const show = jest.fn();
  const onEndRequestUserInteraction = jest.fn();
  const progress = createEnrollmentProgress(show);
  const callbacks = progress.trackConfirmations({ onEndRequestUserInteraction });
  const confirmOnDevice = () => callbacks.onEndRequestUserInteraction?.();
  return { show, onEndRequestUserInteraction, progress, confirmOnDevice };
}

describe("createEnrollmentProgress", () => {
  it("should name each step after its device confirmation for a first agent", () => {
    const { show, progress, confirmOnDevice } = setup();

    confirmOnDevice();
    confirmOnDevice();
    progress.startRegistration();
    confirmOnDevice();
    progress.agentRegistered();
    confirmOnDevice();

    expect(show.mock.calls).toEqual([
      ["connecting-ledger-sync"],
      ["connecting-agent-intent"],
      ["registering-agent"],
      [undefined],
    ]);
  });

  it("should go from Ledger Sync to registering when the Agent Intent identity already exists", () => {
    const { show, progress, confirmOnDevice } = setup();

    progress.startRegistration();
    confirmOnDevice();
    confirmOnDevice();

    expect(show.mock.calls).toEqual([["connecting-ledger-sync"], ["registering-agent"]]);
  });

  it("should still tell the device step that the confirmation ended", () => {
    const { onEndRequestUserInteraction, confirmOnDevice } = setup();

    confirmOnDevice();

    expect(onEndRequestUserInteraction).toHaveBeenCalledTimes(1);
  });
});
