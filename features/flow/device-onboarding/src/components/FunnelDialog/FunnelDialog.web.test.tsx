import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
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

// Radix dismisses on Escape and on an outside interaction unless the handler prevents the event.
jest.mock("@ledgerhq/lumen-ui-react", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const RequestClose = React.createContext<(open: boolean) => void>(() => undefined);
  const OpenState = React.createContext(false);

  function Dialog(props: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    children: React.ReactNode;
  }) {
    return (
      <OpenState.Provider value={props.open}>
        <RequestClose.Provider value={props.onOpenChange}>{props.children}</RequestClose.Provider>
      </OpenState.Provider>
    );
  }

  function DialogContent(props: {
    children: React.ReactNode;
    "data-testid"?: string;
    "aria-label"?: string;
    onEscapeKeyDown?: (event: Event) => void;
    onInteractOutside?: (event: Event) => void;
  }) {
    const open = React.useContext(OpenState);
    const requestClose = React.useContext(RequestClose);
    if (!open) return null;
    const dismissWith = (handler?: (event: Event) => void) => () => {
      const event = new Event("dismiss", { cancelable: true });
      handler?.(event);
      if (!event.defaultPrevented) requestClose(false);
    };
    return (
      <div data-testid={props["data-testid"]} aria-label={props["aria-label"]}>
        <button type="button" data-testid="escape" onClick={dismissWith(props.onEscapeKeyDown)}>
          Escape
        </button>
        <button type="button" data-testid="outside" onClick={dismissWith(props.onInteractOutside)}>
          Outside
        </button>
        {props.children}
      </div>
    );
  }

  return { Dialog, DialogContent };
});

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

  it.each(["escape", "outside"])("reports a dismissal by default on %s", dismissal => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByTestId(dismissal));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each(["escape", "outside"])("ignores %s when it is not dismissible", dismissal => {
    const { onClose } = renderDialog({ dismissible: false });

    fireEvent.click(screen.getByTestId(dismissal));

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByTestId("funnel-dialog")).toBeVisible();
  });
});
