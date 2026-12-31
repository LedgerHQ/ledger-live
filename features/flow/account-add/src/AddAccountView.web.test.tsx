import React from "react";
import { render, screen } from "@testing-library/react";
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
  it("should show only the family's intro while it holds the scan back", () => {
    const intro = {
      Component: () => <p>family intro</p>,
      onAllow: () => undefined,
      onCancel: () => undefined,
    };

    render(<AddAccountView {...viewProps({ visible: false, intro })} />);

    expect(screen.getByText("family intro")).toBeTruthy();
    expect(screen.queryByTestId("add-account-selection")).toBeNull();
  });

  it("should expose the selection state of every row", () => {
    render(<AddAccountView {...viewProps()} />);

    expect(screen.getByTestId("add-account-row-selected").getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(screen.getByTestId("add-account-row-other").getAttribute("aria-pressed")).toBe("false");
  });

  it("should keep the continue button disabled when nothing can be continued", () => {
    render(<AddAccountView {...viewProps({ canContinue: false })} />);

    expect(screen.getByTestId("add-account-continue")).toHaveProperty("disabled", true);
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

  it("should keep a row mounted when the count in its section title changes", () => {
    const props = viewProps();
    const { rerender } = render(<AddAccountView {...props} />);
    const row = screen.getByTestId("add-account-row-selected");

    rerender(
      <AddAccountView
        {...props}
        sections={[{ id: "used", title: "We found 2 accounts", rows: [selectedRow, otherRow] }]}
      />,
    );

    expect(screen.getByTestId("add-account-row-selected")).toBe(row);
  });

  it("should toggle a row when it is pressed", () => {
    const onToggle = jest.fn();
    render(<AddAccountView {...viewProps({ onToggle })} />);

    screen.getByTestId("add-account-row-other").click();

    expect(onToggle).toHaveBeenCalledWith("other");
  });

  it("should offer to edit the name of a row when the app has an editor", () => {
    const onEditName = jest.fn();
    const onToggle = jest.fn();
    render(<AddAccountView {...viewProps({ onEditName, onToggle })} />, { wrapper: I18nWrapper });

    screen.getByTestId("add-account-edit-name-other").click();

    expect(onEditName).toHaveBeenCalledWith("other");
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("should not offer to edit a name when the app has no editor", () => {
    render(<AddAccountView {...viewProps()} />);

    expect(screen.queryByTestId("add-account-edit-name-other")).toBeNull();
  });

  it("should list the accounts found while scanning and let the user stop", () => {
    const onStop = jest.fn();
    render(<AddAccountView {...viewProps({ visible: false, scanning: scanningProps(onStop) })} />);

    expect(screen.getByText("Checking the blockchain")).toBeTruthy();
    expect(screen.getByText("1 account found")).toBeTruthy();
    expect(screen.getByText("Account 1")).toBeTruthy();
    screen.getByTestId("add-account-stop").click();

    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("should offer to confirm once the scan has ended", () => {
    render(<AddAccountView {...viewProps()} />);

    expect(screen.getByTestId("add-account-continue")).toBeTruthy();
  });

  it.each([
    ["selection", viewProps(), "add-account-row-selected"],
    [
      "scanning",
      viewProps({ visible: false, scanning: scanningProps() }),
      "add-account-found-found",
    ],
  ])("should keep the %s rows at full height so the list scrolls", (_, props, rowTestId) => {
    render(<AddAccountView {...props} />);

    expect(screen.getByTestId(rowTestId).classList).toContain("shrink-0");
  });

  it("should not show the selection while scanning", () => {
    render(<AddAccountView {...viewProps({ scanning: scanningProps() })} />);

    expect(screen.queryByTestId("add-account-selection")).toBeNull();
  });

  it("should draw the scanning background behind the scan page", () => {
    render(
      <AddAccountView
        {...viewProps({
          visible: false,
          scanning: scanningProps(),
          scanningBackground: <div data-testid="backdrop" />,
        })}
      />,
    );

    expect(screen.getByTestId("backdrop")).toBeTruthy();
  });

  it("should not draw the scanning background behind the selection", () => {
    render(
      <AddAccountView {...viewProps({ scanningBackground: <div data-testid="backdrop" /> })} />,
    );

    expect(screen.queryByTestId("backdrop")).toBeNull();
  });
});
