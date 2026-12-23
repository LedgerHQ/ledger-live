import React from "react";
import { View } from "react-native";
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
    scanning: null,
    title: "Accounts",
    rows: [selectedRow, otherRow],
    continueLabel: "Continue",
    canContinue: true,
    busy: false,
    onToggle: () => undefined,
    onContinue: () => undefined,
    ...overrides,
  };
}

const scanningProps = (onStop = jest.fn()) => ({
  title: "Checking the blockchain",
  foundText: "1 account found",
  rows: [{ accountUUID: "found" as AccountUUID, title: "Account 1", detail: "New" }],
  stopLabel: "Stop scanning",
  onStop,
});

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

  it("should only offer to confirm once the scan has ended", () => {
    const onContinue = jest.fn();
    render(<AddAccountView {...viewProps({ onContinue })} />);

    fireEvent.press(screen.getByTestId("add-account-continue"));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("should disable the confirm button while busy", () => {
    render(<AddAccountView {...viewProps({ busy: true })} />);

    expect(screen.getByTestId("add-account-continue").props.accessibilityState).toEqual({
      disabled: true,
    });
  });

  it("should list the accounts found while scanning and let the user stop", () => {
    const onStop = jest.fn();
    render(<AddAccountView {...viewProps({ visible: false, scanning: scanningProps(onStop) })} />);

    expect(screen.getByText("Checking the blockchain")).toBeTruthy();
    expect(screen.getByText("1 account found")).toBeTruthy();
    expect(screen.getByText("Account 1")).toBeTruthy();
    fireEvent.press(screen.getByTestId("add-account-stop"));

    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("should draw the host background behind the selection", () => {
    render(<AddAccountView {...viewProps({ pageBackground: <View testID="backdrop" /> })} />);

    expect(screen.getByTestId("backdrop")).toBeTruthy();
  });
});
