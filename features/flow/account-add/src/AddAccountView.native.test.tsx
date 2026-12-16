import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { AccountUUID } from "@domain/entity-account";
import { AddAccountView } from "./AddAccountView";
import type { AddAccountViewProps } from "./AddAccountView.types";

const selectedRow = {
  accountUUID: "selected" as AccountUUID,
  title: "0",
  detail: "a",
  selected: true,
};
const otherRow = { accountUUID: "other" as AccountUUID, title: "1", detail: "b", selected: false };

function viewProps(overrides: Partial<AddAccountViewProps> = {}): AddAccountViewProps {
  return {
    visible: true,
    title: "Accounts",
    rows: [selectedRow, otherRow],
    continueLabel: "Continue",
    rescanLabel: "Rescan",
    backLabel: "Back",
    canContinue: true,
    busy: false,
    onToggle: () => undefined,
    onContinue: () => undefined,
    onRescan: () => undefined,
    onBack: () => undefined,
    ...overrides,
  };
}

describe("the add account selection view", () => {
  it("should render nothing while it is not visible", () => {
    render(<AddAccountView {...viewProps({ visible: false })} />);

    expect(screen.queryByTestId("add-account-rows")).toBeNull();
  });

  it("should show the notice when there is one", () => {
    render(<AddAccountView {...viewProps({ notice: "Nothing to add" })} />);

    expect(screen.getByText("Nothing to add")).toBeTruthy();
  });

  it("should expose the selection state of every row", () => {
    render(<AddAccountView {...viewProps()} />);

    expect(screen.getByTestId("add-account-row-selected").props.accessibilityState).toEqual({
      checked: true,
    });
    expect(screen.getByTestId("add-account-row-other").props.accessibilityState).toEqual({
      checked: false,
    });
  });

  it("should toggle a row when it is pressed", () => {
    const onToggle = jest.fn();
    render(<AddAccountView {...viewProps({ onToggle })} />);

    fireEvent.press(screen.getByTestId("add-account-row-other"));

    expect(onToggle).toHaveBeenCalledWith("other");
  });

  it("should keep the continue button disabled when nothing can be continued", () => {
    render(<AddAccountView {...viewProps({ canContinue: false })} />);

    expect(screen.getByTestId("add-account-continue").props.accessibilityState).toEqual({
      disabled: true,
    });
  });

  it("should call the matching handler for each footer action", () => {
    const onContinue = jest.fn();
    const onRescan = jest.fn();
    const onBack = jest.fn();
    render(<AddAccountView {...viewProps({ onContinue, onRescan, onBack })} />);

    fireEvent.press(screen.getByTestId("add-account-continue"));
    fireEvent.press(screen.getByTestId("add-account-rescan"));
    fireEvent.press(screen.getByTestId("add-account-back"));

    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onRescan).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("should disable every footer action while busy", () => {
    render(<AddAccountView {...viewProps({ busy: true })} />);

    for (const testID of ["add-account-continue", "add-account-rescan", "add-account-back"]) {
      expect(screen.getByTestId(testID).props.accessibilityState).toEqual({ disabled: true });
    }
  });
});
