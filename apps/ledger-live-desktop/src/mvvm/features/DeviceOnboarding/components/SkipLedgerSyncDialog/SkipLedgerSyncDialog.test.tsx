import React from "react";
import { fireEvent, render, screen } from "tests/testSetup";
import type { SkipLedgerSyncSlotProps } from "@features/flow-device-onboarding/web";
import { renderSkipLedgerSync, skipLedgerSyncDialogTestIds } from ".";

function renderDialog(overrides: Partial<SkipLedgerSyncSlotProps> = {}) {
  const props: SkipLedgerSyncSlotProps = {
    isOpen: true,
    onClose: jest.fn(),
    onClosePressed: jest.fn(),
    onActivate: jest.fn(),
    onSkip: jest.fn(),
    ...overrides,
  };
  render(<>{renderSkipLedgerSync(props)}</>);
  return props;
}

describe("SkipLedgerSyncDialog", () => {
  it("should ask for confirmation while it is open", () => {
    renderDialog();

    expect(screen.getByText("Skip enabling sync?")).toBeVisible();
    expect(screen.getByTestId(skipLedgerSyncDialogTestIds.confirm)).toHaveTextContent("Yes, skip");
    expect(screen.getByTestId(skipLedgerSyncDialogTestIds.goBack)).toHaveTextContent("No, go back");
  });

  it("should show nothing while it is closed", () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByTestId(skipLedgerSyncDialogTestIds.dialog)).toBeNull();
  });

  it("should skip, and only skip, on Yes skip", () => {
    const { onSkip, onClose, onActivate } = renderDialog();

    fireEvent.click(screen.getByTestId(skipLedgerSyncDialogTestIds.confirm));

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("should close without skipping or activating on No, go back", () => {
    const { onSkip, onClose, onActivate } = renderDialog();

    fireEvent.click(screen.getByTestId(skipLedgerSyncDialogTestIds.goBack));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("should report a user close, then close, from the header X", () => {
    const { onClose, onClosePressed, onSkip, onActivate } = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClosePressed).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
  });
});
