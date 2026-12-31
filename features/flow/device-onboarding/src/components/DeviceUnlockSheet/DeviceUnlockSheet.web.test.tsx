import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { funnelTestIds } from "../../testIds";
import { DeviceUnlockSheet } from "./DeviceUnlockSheet";
import type { DeviceUnlockSheetProps } from "./DeviceUnlockSheet.types";

const COPY = {
  en: {
    translation: {
      "deviceIntentExecutor.genericStates.unlockDevice.title": "Unlock your {{productName}}",
      "deviceOnboarding.continueOnDevice.description":
        "Follow the instructions displayed on your Secure Screen.",
    },
  },
};

function renderSheet(props: Partial<DeviceUnlockSheetProps> = {}) {
  const allProps: DeviceUnlockSheetProps = {
    isOpen: true,
    deviceModelId: "stax",
    productName: "Ledger Stax",
    ...props,
  };
  const view = render(
    <I18nTestProvider resources={COPY}>
      <DeviceUnlockSheet {...allProps} />
    </I18nTestProvider>,
  );
  const rerender = (next: Partial<DeviceUnlockSheetProps>) =>
    view.rerender(
      <I18nTestProvider resources={COPY}>
        <DeviceUnlockSheet {...allProps} {...next} />
      </I18nTestProvider>,
    );

  return { rerender };
}

describe("DeviceUnlockSheet (web)", () => {
  it("asks the user to unlock the device over the current screen", () => {
    renderSheet();

    expect(screen.getByTestId(funnelTestIds.unlockSheet)).toBeVisible();
    expect(screen.getByLabelText("Unlock your Ledger Stax")).toBeVisible();
    expect(
      screen.getByText("Follow the instructions displayed on your Secure Screen."),
    ).toBeVisible();
  });

  it("shows nothing while closed", () => {
    renderSheet({ isOpen: false });

    expect(screen.queryByTestId(funnelTestIds.unlockSheet)).toBeNull();
  });

  it("has no close control, so the user cannot dismiss it", () => {
    renderSheet();

    expect(screen.queryByRole("button", { name: /close/i })).toBeNull();
  });

  it("stays open on Escape", () => {
    renderSheet();

    fireEvent.keyDown(screen.getByTestId(funnelTestIds.unlockSheet), { key: "Escape" });

    expect(screen.getByTestId(funnelTestIds.unlockSheet)).toBeVisible();
  });

  it("should show a close button only while dismissal is allowed", () => {
    const { rerender } = renderSheet({ onClose: jest.fn() });
    expect(screen.getByRole("button", { name: /close/i })).toBeVisible();

    rerender({ onClose: undefined });
    expect(screen.queryByRole("button", { name: /close/i })).toBeNull();
  });

  it("closes once the device is unlocked", () => {
    const { rerender } = renderSheet();

    rerender({ isOpen: false });

    expect(screen.queryByTestId(funnelTestIds.unlockSheet)).toBeNull();
  });
});
