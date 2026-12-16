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
});
