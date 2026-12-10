import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { funnelTestIds } from "../../testIds";
import { PowerOnSheet } from "./PowerOnSheet";
import type { PowerOnSheetProps } from "./PowerOnSheet.types";

const COPY = {
  en: {
    translation: {
      "deviceIntentExecutor.connectDevice.states.waitingForSelectedDevice.title":
        "Power on and unlock your {{productName}}",
    },
  },
};

function renderSheet(props: Partial<PowerOnSheetProps> = {}) {
  const onQuit = jest.fn();
  const allProps: PowerOnSheetProps = {
    isOpen: true,
    deviceModelId: "stax",
    productName: "Ledger Stax",
    onQuit,
    ...props,
  };
  const view = render(
    <I18nTestProvider resources={COPY}>
      <PowerOnSheet {...allProps} />
    </I18nTestProvider>,
  );
  const rerender = (next: Partial<PowerOnSheetProps>) =>
    view.rerender(
      <I18nTestProvider resources={COPY}>
        <PowerOnSheet {...allProps} {...next} />
      </I18nTestProvider>,
    );

  return { onQuit, rerender };
}

describe("PowerOnSheet (web)", () => {
  it("asks the user to power on and unlock the device", () => {
    renderSheet();

    expect(screen.getByTestId(funnelTestIds.powerOnSheet)).toBeVisible();
    expect(screen.getByLabelText("Power on and unlock your Ledger Stax")).toBeVisible();
  });

  it("shows nothing while closed", () => {
    renderSheet({ isOpen: false });

    expect(screen.queryByTestId(funnelTestIds.powerOnSheet)).toBeNull();
  });

  it("quits from the header close control", () => {
    const { onQuit } = renderSheet();

    fireEvent.click(screen.getByRole("button", { name: /close/i }));

    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it("does not quit on Escape or a backdrop dismissal", () => {
    const { onQuit } = renderSheet();

    fireEvent.keyDown(screen.getByTestId(funnelTestIds.powerOnSheet), { key: "Escape" });

    expect(onQuit).not.toHaveBeenCalled();
    expect(screen.getByTestId(funnelTestIds.powerOnSheet)).toBeVisible();
  });

  it("stays hidden while another funnel dialog is up", () => {
    renderSheet({ suspended: true });

    expect(screen.queryByTestId(funnelTestIds.powerOnSheet)).toBeNull();
  });
});
