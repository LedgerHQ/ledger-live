import React from "react";
import type { TransportIdentifier } from "@ledgerhq/device-management-kit";
import { BaseConnectionErrorTypes, type ConnectionError } from "@ledgerhq/live-dmk-desktop";
import { ConnectivityUIStateTypes, type ConnectionErrorUIState } from "@ledgerhq/live-dmk-shared";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { screen } from "@testing-library/react";
import { render } from "tests/testSetup";

import { ConnectionErrorState } from "./ConnectionErrorState";

function renderState(state: Partial<ConnectionErrorUIState<ConnectionError>> = {}) {
  return render(
    <ConnectionErrorState
      state={{
        type: ConnectivityUIStateTypes.ConnectionError,
        error: { type: BaseConnectionErrorTypes.Unknown },
        device: {
          transport: "WEB-HID" as TransportIdentifier,
          deviceModelId: DeviceModelId.nanoX,
          id: "device-id",
          name: "Nano X 1A2B",
        },
        retry: jest.fn(),
        ignore: jest.fn(),
        ...state,
      }}
    />,
  );
}

describe("ConnectionErrorState", () => {
  it("GIVEN an unknown connection error WHEN rendering THEN it shows the title, description, tip and retry CTA", () => {
    // WHEN
    renderState();

    // THEN
    expect(screen.getByText("Pairing unsuccessful")).toBeVisible();
    expect(screen.getByText("Please try again.")).toBeVisible();
    expect(screen.getByText("Make sure your device is unlocked.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("GIVEN an unknown connection error WHEN clicking the retry CTA THEN it calls retry", async () => {
    // GIVEN
    const retry = jest.fn();
    const { user } = renderState({ retry });

    // WHEN
    await user.click(screen.getByRole("button", { name: "Try again" }));

    // THEN
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("GIVEN a non-desktop connection error WHEN rendering THEN it renders nothing", () => {
    // WHEN
    const { container } = renderState({
      error: { type: "ble-pairing-refused" },
    } as unknown as Partial<ConnectionErrorUIState<ConnectionError>>);

    // THEN
    expect(container).toBeEmptyDOMElement();
  });
});
