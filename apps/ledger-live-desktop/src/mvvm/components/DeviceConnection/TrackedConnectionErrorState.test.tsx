import React from "react";
import {
  BaseConnectionErrorTypes,
  ConnectDeviceUIStateTypes,
  type ConnectDeviceUIState,
} from "@ledgerhq/live-dmk-desktop";
import { screen } from "@testing-library/react";
import { render } from "tests/testSetup";
import { TrackScreen } from "@shared/analytics-react";

import {
  CONNECT_DEVICE_BUTTON,
  PAGE_CONNECT_DEVICE,
  trackConnectDeviceButtonClicked,
} from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";
import {
  DeviceIntentTrackingTestWrapper,
  makeKnownDevice,
} from "LLD/components/DeviceIntentExecutor/Connection/testUtils";
import { TrackedConnectionErrorState } from "./TrackedConnectionErrorState";

jest.mock("@shared/analytics-react", () => ({
  ...jest.requireActual("@shared/analytics-react"),
  TrackScreen: jest.fn(() => null),
}));

jest.mock("LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent", () => ({
  ...jest.requireActual("LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent"),
  trackConnectDeviceButtonClicked: jest.fn(),
}));

type ConnectionErrorUIState = Extract<
  ConnectDeviceUIState,
  { type: typeof ConnectDeviceUIStateTypes.ConnectionError }
>;

function renderState(state: Partial<ConnectionErrorUIState> = {}, isNewDevice?: boolean) {
  return render(
    <TrackedConnectionErrorState
      isNewDevice={isNewDevice}
      state={
        {
          type: ConnectDeviceUIStateTypes.ConnectionError,
          error: { type: BaseConnectionErrorTypes.Unknown },
          device: makeKnownDevice(),
          retry: jest.fn(),
          ignore: jest.fn(),
          ...state,
        } as ConnectionErrorUIState
      }
    />,
    { wrapper: DeviceIntentTrackingTestWrapper },
  );
}

describe("TrackedConnectionErrorState", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("GIVEN an unknown connection error WHEN rendering THEN it tracks the connection error page", () => {
    // WHEN
    renderState();

    // THEN
    expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
      expect.objectContaining({ category: PAGE_CONNECT_DEVICE.ConnectionError }),
      undefined,
    );
  });

  it("GIVEN a flow that knows the device is new WHEN rendering THEN it tracks the page with isNewDevice", () => {
    // WHEN
    renderState({}, true);

    // THEN
    expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
      expect.objectContaining({ category: PAGE_CONNECT_DEVICE.ConnectionError, isNewDevice: true }),
      undefined,
    );
  });

  it("GIVEN the DIE, which does not know whether the device is new, WHEN rendering THEN it tracks the page without isNewDevice", () => {
    // WHEN
    renderState();

    // THEN
    expect(jest.mocked(TrackScreen).mock.calls[0][0]).not.toHaveProperty("isNewDevice");
  });

  it("GIVEN an unknown connection error WHEN clicking the retry CTA THEN it tracks the button and calls retry", async () => {
    // GIVEN
    const retry = jest.fn();
    const { user } = renderState({ retry });

    // WHEN
    await user.click(screen.getByRole("button", { name: "Try again" }));

    // THEN
    expect(trackConnectDeviceButtonClicked).toHaveBeenCalledWith(
      expect.objectContaining({ button: CONNECT_DEVICE_BUTTON.Retry }),
    );
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("GIVEN a non-desktop connection error WHEN rendering THEN it tracks nothing and renders nothing", () => {
    // WHEN
    const { container } = renderState({
      error: { type: "ble-pairing-refused" },
    } as unknown as Partial<ConnectionErrorUIState>);

    // THEN
    expect(container).toBeEmptyDOMElement();
    expect(jest.mocked(TrackScreen)).not.toHaveBeenCalled();
  });
});
