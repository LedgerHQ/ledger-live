import React from "react";
import { Subject } from "rxjs";
import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { InstallLanguageEvent } from "@ledgerhq/live-common/hw/installLanguage";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { act, fireEvent, render, screen, waitFor } from "tests/testSetup";
import { CONNECTION_TYPES } from "~/renderer/analytics/hooks/variables";
import { DeviceLanguageDialog, deviceLanguageDialogTestIds } from ".";
import type { DeviceLanguageDialogProps } from "./types";

// The real installer and device blocker run on top of this stream. It stands in for the
// events that the device emits while a language is installed.
let installEvents: Subject<InstallLanguageEvent>;

jest.mock("@ledgerhq/live-common/hw/installLanguage", () => ({
  __esModule: true,
  default: () => installEvents.asObservable(),
}));

const device: Device = { deviceId: "device-id", modelId: DeviceModelId.stax, wired: true };

function renderDialog() {
  const props: DeviceLanguageDialogProps = {
    device,
    deviceModelInfo: { modelId: DeviceModelId.stax, deviceInfo: {} as DeviceInfo, apps: [] },
    currentLanguage: "fr",
    analyticsContext: "Page SyncOnboarding",
    analyticsPayload: { deviceType: DeviceModelId.stax, connectionType: CONNECTION_TYPES.USB },
    onClose: jest.fn(),
  };
  render(<DeviceLanguageDialog {...props} />, {
    initialRoute: "/settings/debug/deviceOnboarding",
  });
  return props;
}

function pressEscape() {
  fireEvent.keyDown(screen.getByTestId(deviceLanguageDialogTestIds.dialog), { key: "Escape" });
}

function emit(event: InstallLanguageEvent) {
  act(() => installEvents.next(event));
}

describe("DeviceLanguageDialog", () => {
  beforeEach(() => {
    installEvents = new Subject();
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

    pressEscape();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should stay open through approval and installation until the user closes it", async () => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Change language" }));
    await waitFor(() => expect(installEvents.observed).toBe(true));
    emit({ type: "devicePermissionRequested" });
    await waitFor(() => expect(screen.getByTestId("allow-language-installation")).toBeVisible());

    pressEscape();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();

    emit({ type: "progress", progress: 0.5 });
    await waitFor(() => expect(screen.getByTestId("installing-language-progress")).toBeVisible());

    pressEscape();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();

    emit({ type: "languageInstalled" });
    fireEvent.click(await screen.findByTestId(deviceLanguageDialogTestIds.close));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("allows Escape after an install error", async () => {
    const { onClose } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Change language" }));
    await waitFor(() => expect(installEvents.observed).toBe(true));
    act(() => installEvents.error(new Error("Install failed")));
    await waitFor(() => expect(screen.getByRole("button", { name: "Close" })).toBeVisible());
    pressEscape();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
