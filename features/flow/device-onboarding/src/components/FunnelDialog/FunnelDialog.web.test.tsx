import React from "react";
import { render, screen } from "@testing-library/react";
import { FunnelDialog } from "./FunnelDialog";

function renderDialog(overrides: Partial<React.ComponentProps<typeof FunnelDialog>> = {}) {
  const onClose = jest.fn();
  render(
    <FunnelDialog
      isOpen
      ariaLabel="Pause setup"
      onClose={onClose}
      testID="funnel-dialog"
      {...overrides}
    >
      <p>Pause setup for now?</p>
    </FunnelDialog>,
  );
  return { onClose };
}

describe("FunnelDialog", () => {
  it("shows its content, named for assistive technologies, while it is open", () => {
    renderDialog();

    expect(screen.getByTestId("funnel-dialog")).toBeVisible();
    expect(screen.getByLabelText("Pause setup")).toBeVisible();
    expect(screen.getByText("Pause setup for now?")).toBeVisible();
  });

  it("shows nothing while it is closed", () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByTestId("funnel-dialog")).toBeNull();
  });

  it("stays hidden while another funnel dialog is up", () => {
    renderDialog({ suspended: true });

    expect(screen.queryByTestId("funnel-dialog")).toBeNull();
  });

  it("does not report a dismissal on its own", () => {
    const { onClose } = renderDialog();

    expect(onClose).not.toHaveBeenCalled();
  });
});
