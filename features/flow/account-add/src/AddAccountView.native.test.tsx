import React from "react";
import { View } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { AccountUUID } from "@domain/entity-account";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { AddAccountView } from "./AddAccountView";
import type { AddAccountViewProps } from "./AddAccountView.types";

const selectedRow = {
  accountUUID: "selected" as AccountUUID,
  name: "Ethereum 1",
  address: "0xC5...C0D8",
  amount: "0.118 ETH",
  countervalue: "$5,969.83",
  selected: true,
};
const otherRow = { accountUUID: "other" as AccountUUID, name: "Ethereum 2", selected: false };
const networkIcon = { ledgerId: "ethereum", ticker: "ETH" };

function viewProps(overrides: Partial<AddAccountViewProps> = {}): AddAccountViewProps {
  return {
    visible: true,
    scanning: null,
    title: "Accounts",
    sections: [
      { id: "used" as const, title: "We found 1 account", rows: [selectedRow] },
      { id: "new" as const, title: "New account", rows: [otherRow] },
    ],
    networkIcon,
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
  sections: [
    {
      id: "used" as const,
      title: "1 account found",
      rows: [{ accountUUID: "found" as AccountUUID, name: "Account 1" }],
    },
  ],
  networkIcon,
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

  it("should show the name, address and amounts of each account under its section", () => {
    render(<AddAccountView {...viewProps()} />);

    expect(screen.getByText("We found 1 account")).toBeTruthy();
    expect(screen.getByText("New account")).toBeTruthy();
    expect(screen.getByText("Ethereum 1")).toBeTruthy();
    expect(screen.getByText("0xC5...C0D8")).toBeTruthy();
    expect(screen.getByText("0.118 ETH")).toBeTruthy();
    expect(screen.getByText("$5,969.83")).toBeTruthy();
  });

  it("should toggle a row when it is pressed", () => {
    const onToggle = jest.fn();
    render(<AddAccountView {...viewProps({ onToggle })} />);

    fireEvent.press(screen.getByTestId("add-account-row-other"));

    expect(onToggle).toHaveBeenCalledWith("other");
  });

  it("should offer to edit the name of a row behind a swipe", () => {
    const onEditName = jest.fn();
    const onToggle = jest.fn();
    render(<AddAccountView {...viewProps({ onEditName, onToggle })} />, { wrapper: I18nWrapper });

    expect(screen.getAllByTestId("add-account-swipe-hint")).toHaveLength(1);
    fireEvent.press(screen.getByTestId("add-account-edit-name-other"));

    expect(onEditName).toHaveBeenCalledWith("other");
    expect(onToggle).not.toHaveBeenCalled();
    expect(screen.queryByTestId("add-account-swipe-hint")).toBeNull();
  });

  it("should not offer to edit a name when the app has no editor", () => {
    render(<AddAccountView {...viewProps()} />);

    expect(screen.queryByTestId("add-account-edit-name-other")).toBeNull();
    expect(screen.queryByTestId("add-account-swipe-hint")).toBeNull();
  });

  it("should keep the continue button disabled when nothing can be continued", () => {
    render(<AddAccountView {...viewProps({ canContinue: false })} />);

    expect(screen.getByTestId("disabled-add-account-continue").props.accessibilityState).toEqual({
      disabled: true,
    });
  });

  it("should only offer to confirm once the scan has ended", () => {
    const onContinue = jest.fn();
    render(<AddAccountView {...viewProps({ onContinue })} />);

    fireEvent.press(screen.getByTestId("enabled-add-account-continue"));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("should disable the confirm button while busy", () => {
    render(<AddAccountView {...viewProps({ busy: true })} />);

    expect(screen.getByTestId("disabled-add-account-continue").props.accessibilityState).toEqual({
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

  it("should draw the scanning background behind the scan page", () => {
    render(
      <AddAccountView
        {...viewProps({
          visible: false,
          scanning: scanningProps(),
          scanningBackground: <View testID="backdrop" />,
        })}
      />,
    );

    expect(screen.getByTestId("backdrop")).toBeTruthy();
  });

  it("should not draw the scanning background behind the selection", () => {
    render(<AddAccountView {...viewProps({ scanningBackground: <View testID="backdrop" /> })} />);

    expect(screen.queryByTestId("backdrop")).toBeNull();
  });
});
