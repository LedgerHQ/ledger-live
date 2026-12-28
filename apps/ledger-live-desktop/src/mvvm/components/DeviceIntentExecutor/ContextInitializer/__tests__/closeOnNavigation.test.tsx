import React from "react";
import { BlockingStateType } from "@ledgerhq/live-dmk-shared";
import { DeviceIntentTrackingProvider } from "@ledgerhq/live-dmk-shared/react";
import { render, screen } from "tests/testSetup";
import ContextInitializer from "..";
import { useContextInitializerViewModel } from "../useContextInitializerViewModel";
import { connectionResult, deviceInitializationInput, initializerDevice } from "../testUtils";

jest.mock("../useContextInitializerViewModel", () => ({
  useContextInitializerViewModel: jest.fn(),
}));

describe("ContextInitializer navigation", () => {
  it("GIVEN a device out of storage WHEN going to My Ledger THEN it closes the executor", async () => {
    // GIVEN
    jest.mocked(useContextInitializerViewModel).mockReturnValue({
      state: { type: BlockingStateType.DeviceOutOfStorageSpace, appNames: ["Solana"] },
      device: initializerDevice,
    });
    const onClose = jest.fn();
    const { user } = render(
      <DeviceIntentTrackingProvider value={{ sourceFlow: "add_account" }}>
        <ContextInitializer
          connectionResult={connectionResult}
          deviceInitializationInput={deviceInitializationInput}
          onContextInitialized={jest.fn()}
          onDeviceDisconnected={jest.fn()}
          onClose={onClose}
        />
      </DeviceIntentTrackingProvider>,
    );

    // WHEN
    await user.click(screen.getByRole("button", { name: "Go to My Ledger" }));

    // THEN
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
