import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { SignedOperation } from "@ledgerhq/types-live";
import { render, screen } from "@tests/test-renderer";
import { isModalLockedSelector } from "~/reducers/appstate";
import { renderInDeviceIntentSheet } from "../../../../__tests__/renderInDeviceIntentSheet";
import { SignTransactionIntentComponentLWM } from "./componentLWM";

const jobState = { type: "device-signature-requested", deviceModelId: DeviceModelId.stax } as const;

describe("SignTransactionIntentComponentLWM", () => {
  it("titles a sponsored send's transfer as its own step", () => {
    render(
      <SignTransactionIntentComponentLWM
        jobState={jobState}
        extraProps={{ sponsoredTransfer: true, deviceName: "Lily's Flex" }}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("send-signature-prompt")).toBeOnTheScreen();
    expect(screen.getByText("Confirm transfer")).toBeOnTheScreen();
    expect(screen.getByText("Lily's Flex")).toBeOnTheScreen();
  });

  it("titles a sponsored send's sheet as the second of the two signatures", () => {
    renderInDeviceIntentSheet(
      <SignTransactionIntentComponentLWM
        jobState={jobState}
        extraProps={{ sponsoredTransfer: true, deviceName: "Lily's Flex" }}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("bottom-sheet-header-title")).toHaveTextContent("Step 2 of 2");
  });

  it("keeps the default sheet header for a standard send", () => {
    renderInDeviceIntentSheet(
      <SignTransactionIntentComponentLWM
        jobState={jobState}
        extraProps={{ sponsoredTransfer: false, deviceName: "Lily's Flex" }}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByText("Step 2 of 2")).toBeNull();
  });

  it.each([
    ["pending", { type: "pending", deviceModelId: DeviceModelId.stax } as const],
    ["device-signature-requested", jobState],
    ["device-streaming", { type: "device-streaming", progress: 0.5 } as const],
  ])("locks the sheet while the device is %s", (_, lockedJobState) => {
    const { store } = renderInDeviceIntentSheet(
      <SignTransactionIntentComponentLWM
        jobState={lockedJobState}
        extraProps={{ sponsoredTransfer: true, deviceName: "Lily's Flex" }}
        onClose={jest.fn()}
      />,
    );

    expect(isModalLockedSelector(store.getState())).toBe(true);
    expect(screen.queryByTestId("bottom-sheet-header-close-button")).toBeNull();
  });

  it("unlocks the sheet once the device has signed", () => {
    const { store } = renderInDeviceIntentSheet(
      <SignTransactionIntentComponentLWM
        jobState={{ type: "signed", signedOperation: { signature: "transfer" } as SignedOperation }}
        extraProps={{ sponsoredTransfer: true, deviceName: "Lily's Flex" }}
        onClose={jest.fn()}
      />,
    );

    expect(isModalLockedSelector(store.getState())).toBe(false);
  });

  it("lets the user close the sheet after a refusal", () => {
    const { store } = renderInDeviceIntentSheet(
      <SignTransactionIntentComponentLWM
        jobState={{ type: "cancelled", retry: jest.fn() }}
        extraProps={{ sponsoredTransfer: true, deviceName: "Lily's Flex" }}
        onClose={jest.fn()}
      />,
    );

    expect(isModalLockedSelector(store.getState())).toBe(false);
    expect(screen.getByTestId("bottom-sheet-header-close-button")).toBeOnTheScreen();
  });

  it("leaves a standard send's sheet closable while the device signs", () => {
    const { store } = renderInDeviceIntentSheet(
      <SignTransactionIntentComponentLWM
        jobState={jobState}
        extraProps={{ sponsoredTransfer: false, deviceName: "Lily's Flex" }}
        onClose={jest.fn()}
      />,
    );

    expect(isModalLockedSelector(store.getState())).toBe(false);
  });

  it("keeps the device prompt for a standard send", () => {
    render(
      <SignTransactionIntentComponentLWM
        jobState={jobState}
        extraProps={{ sponsoredTransfer: false, deviceName: "Lily's Flex" }}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByText(/^Continue\s+on\s+your\s+Ledger\s+Stax$/)).toBeOnTheScreen();
    expect(screen.queryByText("Confirm transfer")).toBeNull();
    expect(screen.queryByText("Lily's Flex")).toBeNull();
  });
});
