import React from "react";
import {
  BaseDiscoveryErrorTypes,
  ConnectNewDeviceUIStateTypes,
  webHidTransportIdentifier,
  type ConnectNewDeviceUIState,
} from "@ledgerhq/live-dmk-desktop";
import { DeviceIntentTrackingProvider } from "@ledgerhq/live-dmk-shared/react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import { render, screen } from "tests/testSetup";

import { ConnectNewDeviceView } from "./ConnectNewDeviceView";
import type { ConnectNewDeviceNonErrorUIState } from "./types";

jest.mock("@shared/lottie/web", () => ({
  Lottie: ({ testID }: { testID?: string }) => <div data-testid={testID} />,
}));

jest.mock("@shared/analytics-react", () => ({
  ...jest.requireActual("@shared/analytics-react"),
  TrackScreen: jest.fn(() => null),
}));

const device = {
  id: "stax-id",
  name: "Stax 1A2B",
  deviceModelId: DeviceModelId.stax,
  transport: webHidTransportIdentifier,
};

const discoveringState: ConnectNewDeviceNonErrorUIState = {
  type: ConnectNewDeviceUIStateTypes.Discovering,
  devices: [{ key: "stax", device, isAvailable: true, onSelect: jest.fn() }],
  scanningTransports: [webHidTransportIdentifier],
  showDeviceNotFound: true,
};

const unknownDiscoveryError: ConnectNewDeviceUIState = {
  type: ConnectNewDeviceUIStateTypes.DiscoveryError,
  error: { type: BaseDiscoveryErrorTypes.Unknown },
  retry: jest.fn(),
  ignore: jest.fn(),
  close: jest.fn(),
};

const element = (viewState: ConnectNewDeviceUIState, onDeviceNotFound = jest.fn()) => (
  <DeviceIntentTrackingProvider value={{ sourceFlow: "onboarding" }}>
    <ConnectNewDeviceView
      state={viewState}
      lastNonErrorState={discoveringState}
      onDeviceNotFound={onDeviceNotFound}
      onCloseErrorDialog={jest.fn()}
      checkIsNewDevice={() => true}
    />
  </DeviceIntentTrackingProvider>
);

function renderView(state: ConnectNewDeviceUIState) {
  const view = render(element(state));

  return {
    ...view,
    rerenderState: (viewState: ConnectNewDeviceUIState) => view.rerender(element(viewState)),
  };
}

const discoveringPageCalls = () =>
  jest
    .mocked(TrackScreen)
    .mock.calls.filter(([props]) => props.category === "Connect Device - Discovering");

const trackedEvents = (eventName: string) =>
  jest
    .mocked(track)
    .mock.calls.filter(([name]) => name === eventName)
    .map(([, properties]) => properties);

describe("ConnectNewDeviceView tracking", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("GIVEN discovery runs, WHEN the list shows, THEN it should send the Discovering page with the USB scanning mode", () => {
    // WHEN
    renderView(discoveringState);

    // THEN
    expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
      expect.objectContaining({ category: "Connect Device - Discovering", scanningMode: "usb" }),
      undefined,
    );
  });

  it("GIVEN a device the app does not know, WHEN the user selects it, THEN it should send device_selected with isNewDevice true", async () => {
    // GIVEN
    const { user } = renderView(discoveringState);

    // WHEN
    await user.click(screen.getByTestId("connect-new-device-select-stax"));

    // THEN
    expect(trackedEvents("device_selected")).toEqual([
      {
        sourceFlow: "onboarding",
        deviceUxV2: true,
        modelId: DeviceModelId.stax,
        transport: "usb",
        isNewDevice: true,
      },
    ]);
  });

  it("GIVEN the device not found button, WHEN the user clicks it, THEN it should send its button_clicked", async () => {
    // GIVEN
    const { user } = renderView(discoveringState);

    // WHEN
    await user.click(screen.getByRole("button", { name: "I don’t see my device" }));

    // THEN
    expect(trackedEvents("button_clicked")).toEqual([
      { sourceFlow: "onboarding", deviceUxV2: true, button: "I don't see my device" },
    ]);
  });

  it("GIVEN an error dialog over the list, WHEN the error is fixed, THEN it should send the Discovering page again", () => {
    // GIVEN
    const { rerenderState } = renderView(unknownDiscoveryError);
    expect(discoveringPageCalls()).toEqual([]);

    // WHEN
    rerenderState(discoveringState);

    // THEN
    expect(discoveringPageCalls()).not.toEqual([]);
  });

  it("GIVEN a discovery error, WHEN the user presses Escape, THEN it should send Close with the error once", async () => {
    // GIVEN
    const { user } = renderView(unknownDiscoveryError);

    // WHEN
    await user.keyboard("{Escape}");

    // THEN
    expect(trackedEvents("button_clicked")).toEqual([
      { sourceFlow: "onboarding", deviceUxV2: true, button: "Close", subError: "Unknown" },
    ]);
  });

  it("GIVEN a discovery error, WHEN the user clicks the close button of the dialog, THEN it should send Close with the error once", async () => {
    // GIVEN
    const { user } = renderView(unknownDiscoveryError);

    // WHEN
    await user.click(screen.getByRole("button", { name: "Close" }));

    // THEN
    expect(trackedEvents("button_clicked")).toEqual([
      { sourceFlow: "onboarding", deviceUxV2: true, button: "Close", subError: "Unknown" },
    ]);
  });
});
