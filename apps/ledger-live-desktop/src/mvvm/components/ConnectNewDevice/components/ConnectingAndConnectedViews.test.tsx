import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { render, screen } from "tests/testSetup";

import { ConnectedView } from "./ConnectedView";
import { ConnectingView } from "./ConnectingView";

jest.mock("@shared/lottie/web", () => ({
  Lottie: ({ testID }: { testID?: string }) => <div data-testid={testID} />,
}));

describe("ConnectingView", () => {
  it("GIVEN a connection in progress WHEN rendering THEN it shows the loading animation and the title", () => {
    // WHEN
    render(<ConnectingView theme="dark" />);

    // THEN
    expect(screen.getByTestId("connect-new-device-animation-loading")).toBeInTheDocument();
    expect(screen.getByText("Connecting...")).toBeVisible();
  });
});

describe("ConnectedView", () => {
  it("GIVEN a connected Stax WHEN rendering THEN it shows the success animation and the product name", () => {
    // WHEN
    render(<ConnectedView theme="dark" deviceModelId={DeviceModelId.stax} />);

    // THEN
    expect(screen.getByTestId("connect-new-device-animation-success")).toBeInTheDocument();
    expect(screen.getByText("Connected to Ledger Stax")).toBeVisible();
  });
});
