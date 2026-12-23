import React from "react";
import { render, screen } from "@testing-library/react";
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

  it("should toggle a row when it is pressed", () => {
    const onToggle = jest.fn();
    render(<AddAccountView {...viewProps({ onToggle })} />);

    screen.getByTestId("add-account-row-other").click();

    expect(onToggle).toHaveBeenCalledWith("other");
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

  it("should not show the selection while scanning", () => {
    render(<AddAccountView {...viewProps({ scanning: scanningProps() })} />);

    expect(screen.queryByTestId("add-account-selection")).toBeNull();
  });

  it("should draw the host background behind the scan page and the selection", () => {
    render(
      <AddAccountView
        {...viewProps({
          visible: false,
          scanning: scanningProps(),
          pageBackground: <div data-testid="backdrop" />,
        })}
      />,
    );

    expect(screen.getByTestId("backdrop")).toBeTruthy();
  });

  it("should draw the host background behind the selection", () => {
    render(<AddAccountView {...viewProps({ pageBackground: <div data-testid="backdrop" /> })} />);

    expect(screen.getByTestId("backdrop")).toBeTruthy();
  });
});
