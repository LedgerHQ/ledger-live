import React from "react";
import { Linking } from "react-native";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { SignedOperation } from "@ledgerhq/types-live";
import { render, screen } from "@tests/test-renderer";
import { isModalLockedSelector } from "~/reducers/appstate";
import { renderInDeviceIntentSheet } from "../../../../__tests__/renderInDeviceIntentSheet";
import { SignRawTransactionIntentComponentLWM } from "./componentLWM";

const TERMS_URL = "https://provider.example/terms";
const extraProps = {
  providerName: "Provider",
  termsUrl: TERMS_URL,
  deviceName: "Lily's Flex",
};
const signatureRequested = {
  type: "device-signature-requested",
  deviceModelId: DeviceModelId.europa,
} as const;

describe("SignRawTransactionIntentComponentLWM", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("asks for the approval on the device", () => {
    render(
      <SignRawTransactionIntentComponentLWM
        jobState={{ type: "device-signature-requested", deviceModelId: DeviceModelId.stax }}
        extraProps={extraProps}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("send-sponsored-rent-signature-prompt")).toBeOnTheScreen();
    expect(screen.getByText("Approve network fees sponsoring")).toBeOnTheScreen();
  });

  it("tells the user that signing accepts the provider's terms, and opens them", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const { user } = render(
      <SignRawTransactionIntentComponentLWM
        jobState={{ type: "device-signature-requested", deviceModelId: DeviceModelId.stax }}
        extraProps={extraProps}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("send-sponsored-rent-signature-terms")).toHaveTextContent(
      "By signing this transaction, you agree to Provider's Terms and Conditions.",
    );
    expect(screen.getByTestId("send-sponsored-rent-signature-terms-link")).toHaveTextContent(
      "Terms and Conditions",
      { exact: true },
    );
    await user.press(screen.getByTestId("send-sponsored-rent-signature-terms-link"));
    expect(openURL).toHaveBeenCalledWith(TERMS_URL);
  });

  it("names the device that signs", () => {
    render(
      <SignRawTransactionIntentComponentLWM
        jobState={signatureRequested}
        extraProps={extraProps}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByText("Lily's Flex")).toBeOnTheScreen();
  });

  it("titles the sheet as the first of the two signatures, and locks it while signing", () => {
    const { store } = renderInDeviceIntentSheet(
      <SignRawTransactionIntentComponentLWM
        jobState={signatureRequested}
        extraProps={extraProps}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("bottom-sheet-header-title")).toHaveTextContent("Step 1 of 2");
    expect(isModalLockedSelector(store.getState())).toBe(true);
    expect(screen.queryByTestId("bottom-sheet-header-close-button")).toBeNull();
  });

  it("unlocks the sheet after a refusal, and its close button tracks and closes it", async () => {
    const { store, user, onSheetClose, onHeaderClosePressed } = renderInDeviceIntentSheet(
      <SignRawTransactionIntentComponentLWM
        jobState={{ type: "cancelled", retry: jest.fn() }}
        extraProps={extraProps}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("bottom-sheet-header-title")).toHaveTextContent("Step 1 of 2");
    expect(isModalLockedSelector(store.getState())).toBe(false);
    await user.press(screen.getByTestId("bottom-sheet-header-close-button"));
    expect(onHeaderClosePressed).toHaveBeenCalled();
    expect(onSheetClose).toHaveBeenCalled();
  });

  it("unlocks the sheet once the device has signed", () => {
    const { store } = renderInDeviceIntentSheet(
      <SignRawTransactionIntentComponentLWM
        jobState={{ type: "signed", signedOperation: { signature: "rent" } as SignedOperation }}
        extraProps={extraProps}
        onClose={jest.fn()}
      />,
    );

    expect(isModalLockedSelector(store.getState())).toBe(false);
  });

  it("shows no terms notice without a provider's terms", () => {
    render(
      <SignRawTransactionIntentComponentLWM
        jobState={{ type: "device-signature-requested", deviceModelId: DeviceModelId.stax }}
        extraProps={{ ...extraProps, termsUrl: null }}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByTestId("send-sponsored-rent-signature-terms")).toBeNull();
  });

  it("shows a loader once the device signed", () => {
    render(
      <SignRawTransactionIntentComponentLWM
        jobState={{ type: "device-signature-granted", deviceModelId: DeviceModelId.stax }}
        extraProps={extraProps}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByTestId("send-sponsored-rent-signature-loading")).toBeOnTheScreen();
  });

  it("offers Close and Retry after a refusal on the device", async () => {
    const onClose = jest.fn();
    const retry = jest.fn();
    const { user } = render(
      <SignRawTransactionIntentComponentLWM
        jobState={{ type: "cancelled", retry }}
        extraProps={extraProps}
        onClose={onClose}
      />,
    );

    expect(screen.getByText("Energy rental canceled")).toBeOnTheScreen();
    await user.press(screen.getByTestId("send-sponsored-rent-signature-cancelled-retry"));
    await user.press(screen.getByTestId("send-sponsored-rent-signature-cancelled-close"));
    expect(retry).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("renders nothing before the job starts", () => {
    const { toJSON } = render(
      <SignRawTransactionIntentComponentLWM
        jobState={undefined}
        extraProps={extraProps}
        onClose={jest.fn()}
      />,
    );

    expect(toJSON()).toBeNull();
  });
});
