import React from "react";
import type { TransportIdentifier } from "@ledgerhq/device-management-kit";
import type { SelectableDevice } from "@ledgerhq/live-dmk-shared";
import { DeviceIntentTrackingProvider } from "@ledgerhq/live-dmk-shared/react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { render, screen } from "tests/testSetup";

import { DiscoveringView } from "./DiscoveringView";

jest.mock("@shared/lottie/web", () => ({
  Lottie: ({ testID }: { testID?: string }) => <div data-testid={testID} />,
}));

const TrackingProvider = ({ children }: { children: React.ReactNode }) => (
  <DeviceIntentTrackingProvider value={{ sourceFlow: "onboarding" }}>
    {children}
  </DeviceIntentTrackingProvider>
);

const renderView = (ui: React.ReactElement) => render(<TrackingProvider>{ui}</TrackingProvider>);

const makeDevice = (id: string, name: string | null) => ({
  transport: "WEB-HID" as TransportIdentifier,
  deviceModelId: DeviceModelId.stax,
  id,
  name,
});

const availableDevice = (id: string, name: string | null, onSelect = jest.fn()) =>
  ({ key: id, device: makeDevice(id, name), isAvailable: true, onSelect }) as SelectableDevice;

describe("DiscoveringView", () => {
  it("GIVEN no device WHEN rendering THEN it shows the USB animation, the title and the description", () => {
    // WHEN
    renderView(
      <DiscoveringView
        isScanning
        isBehindErrorDialog={false}
        checkIsNewDevice={() => true}
        devices={[]}
        showDeviceNotFound={false}
      />,
    );

    // THEN
    expect(screen.getByTestId("connect-new-device-animation-usb")).toBeInTheDocument();
    expect(
      screen.getByText("Connect your Ledger device to your computer with the USB cable"),
    ).toBeVisible();
    expect(screen.getByText("Make sure your Ledger device is unlocked.")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Connect/ })).toBeNull();
  });

  it("GIVEN two available devices WHEN the user clicks Connect on the second one THEN it should select it", async () => {
    // GIVEN
    const onSelect = jest.fn();
    const { user } = renderView(
      <DiscoveringView
        isScanning
        isBehindErrorDialog={false}
        checkIsNewDevice={() => true}
        devices={[
          availableDevice("first", "Stax 1A2B"),
          availableDevice("second", "Stax 3C4D", onSelect),
        ]}
        showDeviceNotFound={false}
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Connect Stax 3C4D" }));

    // THEN
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("GIVEN a device without a name WHEN rendering THEN it should show its product name", () => {
    // WHEN
    renderView(
      <DiscoveringView
        isScanning
        isBehindErrorDialog={false}
        checkIsNewDevice={() => true}
        devices={[availableDevice("first", null)]}
        showDeviceNotFound={false}
      />,
    );

    // THEN
    expect(screen.getByText("Ledger Stax")).toBeVisible();
  });

  it("GIVEN an unavailable device WHEN rendering THEN its Connect button should be disabled", () => {
    // GIVEN
    const unavailableDevice: SelectableDevice = {
      key: "gone",
      device: makeDevice("gone", "Stax 1A2B"),
      isAvailable: false,
    };

    // WHEN
    renderView(
      <DiscoveringView
        isScanning
        isBehindErrorDialog={false}
        checkIsNewDevice={() => true}
        devices={[unavailableDevice]}
        showDeviceNotFound={false}
      />,
    );

    // THEN
    expect(screen.getByRole("button", { name: "Connect Stax 1A2B" })).toBeDisabled();
  });

  it("GIVEN the device not found delay elapsed and a callback WHEN the user clicks the button THEN it should call the callback", async () => {
    // GIVEN
    const onDeviceNotFound = jest.fn();
    const { user } = renderView(
      <DiscoveringView
        isScanning
        isBehindErrorDialog={false}
        checkIsNewDevice={() => true}
        devices={[]}
        showDeviceNotFound
        onDeviceNotFound={onDeviceNotFound}
      />,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "I don’t see my device" }));

    // THEN
    expect(onDeviceNotFound).toHaveBeenCalledTimes(1);
  });

  it("GIVEN the device not found delay elapsed WHEN the caller gives no callback THEN it should hide the button", () => {
    // WHEN
    renderView(
      <DiscoveringView
        isScanning
        isBehindErrorDialog={false}
        checkIsNewDevice={() => true}
        devices={[]}
        showDeviceNotFound
      />,
    );

    // THEN
    expect(screen.queryByRole("button", { name: "I don’t see my device" })).toBeNull();
  });

  it("GIVEN a callback WHEN the device not found delay has not elapsed THEN it should hide the button", () => {
    // WHEN
    renderView(
      <DiscoveringView
        isScanning
        isBehindErrorDialog={false}
        checkIsNewDevice={() => true}
        devices={[]}
        showDeviceNotFound={false}
        onDeviceNotFound={jest.fn()}
      />,
    );

    // THEN
    expect(screen.queryByRole("button", { name: "I don’t see my device" })).toBeNull();
  });
});
