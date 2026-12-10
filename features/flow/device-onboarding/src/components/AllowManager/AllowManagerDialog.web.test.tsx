import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { AllowManagerDialog } from "./AllowManagerDialog";
import { I18nTestProvider } from "@shared/i18n/testing";
import { englishCopy } from "../../__tests__/englishCopy";

function renderWithI18n(ui: React.ReactElement) {
  return render(
    <I18nTestProvider resources={{ en: { translation: englishCopy } }}>{ui}</I18nTestProvider>,
  );
}

const deviceModel = { productName: "Ledger Flex", actionModelId: null };

describe("AllowManagerDialog", () => {
  it("asks the user to allow the manager on the device while it is open", () => {
    renderWithI18n(<AllowManagerDialog isOpen deviceModel={deviceModel} deviceName="My Flex" />);

    expect(screen.getByTestId("allow-manager-dialog")).toBeVisible();
    expect(screen.getByText("My Flex")).toBeVisible();
  });

  it("cannot be dismissed when no close is given", () => {
    renderWithI18n(<AllowManagerDialog isOpen deviceModel={deviceModel} deviceName="My Flex" />);

    expect(screen.queryByRole("button", { name: /close/i })).toBeNull();
  });

  it("can be closed by the user where a close is given", () => {
    const onClose = jest.fn();
    renderWithI18n(
      <AllowManagerDialog
        isOpen
        deviceModel={deviceModel}
        deviceName="My Flex"
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /close/i }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows nothing while it is closed", () => {
    renderWithI18n(
      <AllowManagerDialog isOpen={false} deviceModel={deviceModel} deviceName="My Flex" />,
    );

    expect(screen.queryByTestId("allow-manager-dialog")).toBeNull();
  });
});
