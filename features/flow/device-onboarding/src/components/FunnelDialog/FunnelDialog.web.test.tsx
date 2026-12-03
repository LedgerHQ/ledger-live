import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { FunnelDialog } from "./FunnelDialog";

type DialogMockProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
};

type DialogContentMockProps = {
  children: React.ReactNode;
  "aria-label": string;
  "data-testid"?: string;
};

jest.mock("@ledgerhq/lumen-ui-react", () => ({
  Dialog: ({ open, onOpenChange, children }: DialogMockProps) =>
    open ? (
      <div>
        <button onClick={() => onOpenChange(false)}>dismiss</button>
        {children}
      </div>
    ) : null,
  DialogContent: ({
    children,
    "aria-label": ariaLabel,
    "data-testid": testId,
  }: DialogContentMockProps) => (
    <dialog open aria-label={ariaLabel} data-testid={testId}>
      {children}
    </dialog>
  ),
}));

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

    expect(screen.getByRole("dialog", { name: "Pause setup" })).toBeVisible();
    expect(screen.getByTestId("funnel-dialog")).toBeVisible();
    expect(screen.getByText("Pause setup for now?")).toBeVisible();
  });

  it("shows nothing while it is closed", () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("stays hidden while another funnel dialog is up", () => {
    renderDialog({ suspended: true });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("reports a dismissal to the host", () => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByText("dismiss"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
