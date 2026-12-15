import React from "react";
import type { TransportIdentifier } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { DeviceIntentTrackingProvider } from "@ledgerhq/live-dmk-shared/react";
import { render, screen } from "tests/testSetup";

import { ConnectedView } from "./ConnectedView";
import { ConnectingView } from "./ConnectingView";

jest.mock("@shared/lottie/web", () => ({
  Lottie: ({ testID }: { testID?: string }) => <div data-testid={testID} />,
}));

const TrackingProvider = ({ children }: { children: React.ReactNode }) => (
  <DeviceIntentTrackingProvider value={{ sourceFlow: "onboarding" }}>
    {children}
  </DeviceIntentTrackingProvider>
);

const stax = {
  transport: "WEB-HID" as TransportIdentifier,
  deviceModelId: DeviceModelId.stax,
  id: "stax-id",
  name: "Stax 1A2B",
};

const renderView = (ui: React.ReactElement) => render(<TrackingProvider>{ui}</TrackingProvider>);

describe("ConnectingView", () => {
  it("GIVEN a connection in progress WHEN rendering THEN it shows the loading animation and the title", () => {
    // WHEN
    renderView(<ConnectingView device={stax} isBehindErrorDialog={false} isNewDevice />);

    // THEN
    expect(screen.getByTestId("connect-new-device-animation-loading")).toBeInTheDocument();
    expect(screen.getByText("Connecting...")).toBeVisible();
  });
});

describe("ConnectedView", () => {
  it("GIVEN a connected Stax WHEN rendering THEN it shows the success animation and the product name", () => {
    // WHEN
    renderView(<ConnectedView device={stax} isBehindErrorDialog={false} isNewDevice />);

    // THEN
    expect(screen.getByTestId("connect-new-device-animation-success")).toBeInTheDocument();
    expect(screen.getByText("Connected to Ledger Stax")).toBeVisible();
  });
});
