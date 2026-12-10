import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { FirmwareUpdateAvailableDialog } from "./FirmwareUpdateAvailableDialog";
import { I18nTestProvider } from "@shared/i18n/testing";
import { englishCopy } from "../../__tests__/englishCopy";

function renderWithI18n(ui: React.ReactElement) {
  return render(
    <I18nTestProvider resources={{ en: { translation: englishCopy } }}>{ui}</I18nTestProvider>,
  );
}

function renderDialog(
  overrides: Partial<React.ComponentProps<typeof FirmwareUpdateAvailableDialog>> = {},
) {
  const onUpdate = jest.fn();
  const onClose = jest.fn();
  renderWithI18n(
    <FirmwareUpdateAvailableDialog
      isOpen
      onUpdate={onUpdate}
      onClose={onClose}
      productName="Ledger Flex"
      firmwareVersion="2.3.0"
      {...overrides}
    />,
  );
  return { onUpdate, onClose };
}

describe("FirmwareUpdateAvailableDialog", () => {
  it("offers the update of the device while it is open", () => {
    renderDialog();

    expect(screen.getByTestId("firmware-update-available-dialog")).toBeVisible();
    expect(screen.getByText(/2\.3\.0/)).toBeVisible();
  });

  it("starts the update from its update button", () => {
    const { onUpdate, onClose } = renderDialog();

    fireEvent.click(screen.getByTestId("firmware-update-available-dialog-update"));

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("moves on without updating when the user closes it from its header", () => {
    const { onUpdate, onClose } = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: /close/i }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("shows nothing while it is closed", () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByTestId("firmware-update-available-dialog")).toBeNull();
  });
});
