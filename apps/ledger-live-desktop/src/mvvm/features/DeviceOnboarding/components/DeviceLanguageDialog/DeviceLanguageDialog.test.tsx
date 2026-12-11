import React from "react";
import { DeviceModelId } from "@ledgerhq/devices";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { fireEvent, render, screen } from "tests/testSetup";
import { CONNECTION_TYPES } from "~/renderer/analytics/hooks/variables";
import { DeviceLanguageDialog, deviceLanguageDialogTestIds } from ".";
import type { DeviceLanguageDialogProps } from "./types";

jest.mock("~/renderer/components/ChangeDeviceLanguageAction", () => ({
  __esModule: true,
  default: ({ language, onSuccess }: { language: string; onSuccess: () => void }) => (
    <button onClick={onSuccess}>{`install ${language}`}</button>
  ),
}));

function renderDialog() {
  const props: DeviceLanguageDialogProps = {
    deviceModelInfo: { modelId: DeviceModelId.stax, deviceInfo: {} as DeviceInfo, apps: [] },
    currentLanguage: "fr",
    analyticsContext: "Page SyncOnboarding",
    analyticsPayload: { deviceType: DeviceModelId.stax, connectionType: CONNECTION_TYPES.USB },
    onClose: jest.fn(),
  };
  render(<DeviceLanguageDialog {...props} />);
  return props;
}

describe("DeviceLanguageDialog", () => {
  it("offers to change the device to the app language", () => {
    renderDialog();

    expect(screen.getByText("Change language on Ledger Stax to Français?")).toBeVisible();
    expect(screen.getByTestId(deviceLanguageDialogTestIds.change)).toHaveTextContent(
      "Change language",
    );
    expect(screen.getByTestId(deviceLanguageDialogTestIds.dontChange)).toHaveTextContent(
      "Don't change",
    );
  });

  it("closes on Don't change", () => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByTestId(deviceLanguageDialogTestIds.dontChange));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape while it offers the language", () => {
    const { onClose } = renderDialog();

    fireEvent.keyDown(screen.getByTestId(deviceLanguageDialogTestIds.dialog), { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("installs the language and stays open until the install is done", () => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByTestId(deviceLanguageDialogTestIds.change));
    fireEvent.keyDown(screen.getByTestId(deviceLanguageDialogTestIds.dialog), { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByTestId(deviceLanguageDialogTestIds.close)).toBeNull();

    fireEvent.click(screen.getByText("install french"));
    fireEvent.click(screen.getByTestId(deviceLanguageDialogTestIds.close));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
