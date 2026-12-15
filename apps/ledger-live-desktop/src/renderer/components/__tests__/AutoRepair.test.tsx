import React from "react";
import { Subject } from "rxjs";
import { render, screen } from "tests/testSetup";
import AutoRepair from "../AutoRepair";

let mockRepair = new Subject<{ progress: number }>();
jest.mock("@ledgerhq/live-common/hw/firmwareUpdate-repair", () => ({
  __esModule: true,
  default: () => mockRepair,
}));

jest.mock("~/renderer/modals/RepairModal", () => ({
  __esModule: true,
  default: ({ onReject }: { onReject: () => void }) => <button onClick={onReject}>cancel</button>,
}));

describe("AutoRepair", () => {
  beforeEach(() => {
    mockRepair = new Subject<{ progress: number }>();
  });

  it("is done when the repair completes", () => {
    const onDone = jest.fn();
    const onCancel = jest.fn();
    render(<AutoRepair onDone={onDone} onCancel={onCancel} />);

    mockRepair.complete();

    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("reports a cancellation apart from completion when the caller asks for it", async () => {
    const onDone = jest.fn();
    const onCancel = jest.fn();
    const { user } = render(<AutoRepair onDone={onDone} onCancel={onCancel} />);

    await user.click(screen.getByRole("button", { name: "cancel" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it("keeps treating a cancellation as done without a cancel callback", async () => {
    const onDone = jest.fn();
    const { user } = render(<AutoRepair onDone={onDone} />);

    await user.click(screen.getByRole("button", { name: "cancel" }));

    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
