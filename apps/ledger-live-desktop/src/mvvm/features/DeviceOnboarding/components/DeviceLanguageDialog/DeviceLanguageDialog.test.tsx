import React from "react";
import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { track } from "@shared/analytics";
import { fireEvent, render, screen, waitFor } from "tests/testSetup";
import { DeviceLanguageDialog, deviceLanguageDialogTestIds } from ".";
import type { DeviceLanguageDialogProps } from "./types";

const mockDeviceIntentExecutor = jest.fn();

jest.mock("LLD/components/DeviceIntentExecutor", () => ({
  DeviceIntentExecutor: (props: Record<string, unknown>) => {
    mockDeviceIntentExecutor(props);
    return <div data-testid="device-intent-executor-mock" />;
  },
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const device: Device = { deviceId: "device-id", modelId: DeviceModelId.stax, wired: true };

function renderDialog() {
  const props: DeviceLanguageDialogProps = {
    device,
    language: "french",
    onInstallStarted: jest.fn(),
    onClose: jest.fn(),
  };
  render(<DeviceLanguageDialog {...props} />, {
    initialRoute: "/settings/debug/deviceOnboarding",
  });
  return props;
}

describe("DeviceLanguageDialog", () => {
  beforeEach(() => {
    mockDeviceIntentExecutor.mockClear();
    jest.mocked(track).mockClear();
  });

  it("should offer to change the device to the app language", () => {
    renderDialog();

    expect(screen.getByText("Change language on Ledger Stax to Français?")).toBeVisible();
    expect(screen.getByRole("button", { name: "Change language" })).toHaveTextContent(
      "Change language",
    );
    expect(screen.getByRole("button", { name: "Don't change" })).toHaveTextContent("Don't change");
  });

  it("should close when the user taps Don't change", () => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Don't change" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should close on Escape when it offers the language", () => {
    const { onClose } = renderDialog();

    fireEvent.keyDown(screen.getByTestId(deviceLanguageDialogTestIds.dialog), { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should mount DeviceIntentExecutor when the user taps Change language", async () => {
    const { onInstallStarted, onClose } = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Change language" }));

    expect(onInstallStarted).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("device-intent-executor-mock")).toBeVisible();

    await waitFor(() =>
      expect(mockDeviceIntentExecutor).toHaveBeenLastCalledWith(
        expect.objectContaining({
          enabled: true,
          sourceFlow: "onboarding",
          onUserCancel: onClose,
          deviceConnectionParams: { acceptedDeviceModelIds: ["stax"] },
          deviceInitializationInput: expect.objectContaining({
            allowNonOnboardedDevice: true,
          }),
          intent: expect.objectContaining({
            label: "Install language",
            input: { language: "french" },
          }),
        }),
      ),
    );
  });

  it("should track language installation and refusal errors from the intent", () => {
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Change language" }));

    const lastCall = mockDeviceIntentExecutor.mock.calls.at(-1)?.[0] as {
      intent: {
        onResult?: (result: undefined) => void;
        onJobStateChanged?: (state: { type: "error"; error: Error }) => void;
      };
    };

    lastCall.intent.onResult?.(undefined);
    expect(track).toHaveBeenCalledWith("Page SyncOnboarding LanguageInstalled", {
      selectedLanguage: "french",
    });

    const refusedError = Object.assign(new Error("refused"), {
      name: "LanguageInstallRefusedOnDevice",
    });
    lastCall.intent.onJobStateChanged?.({ type: "error", error: refusedError });
    expect(track).toHaveBeenCalledWith("Page SyncOnboarding LanguageInstallError", {
      error: refusedError,
    });
    expect(track).toHaveBeenCalledWith("User refused languageInstall on device", {
      deviceType: DeviceModelId.stax,
      connectionType: "USB",
      platform: "LLD",
      flow: "SyncOnboarding",
    });
  });
});
