import React from "react";
import {
  BaseDiscoveryErrorTypes,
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
import { DeviceIntentTrackingTestWrapper } from "LLD/components/DeviceIntentExecutor/Connection/testUtils";
import { TrackedDiscoveryErrorState } from "./TrackedDiscoveryErrorState";

jest.mock("@shared/analytics-react", () => ({
  ...jest.requireActual("@shared/analytics-react"),
  TrackScreen: jest.fn(() => null),
}));

jest.mock("LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent", () => ({
  ...jest.requireActual("LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent"),
  trackConnectDeviceButtonClicked: jest.fn(),
}));

type DiscoveryErrorUIState = Extract<
  ConnectDeviceUIState,
  { type: typeof ConnectDeviceUIStateTypes.DiscoveryError }
>;

function renderState(state: Partial<DiscoveryErrorUIState> = {}) {
  return render(
    <TrackedDiscoveryErrorState
      state={
        {
          type: ConnectDeviceUIStateTypes.DiscoveryError,
          error: { type: BaseDiscoveryErrorTypes.Unknown },
          retry: jest.fn(),
          ignore: jest.fn(),
          ...state,
        } as DiscoveryErrorUIState
      }
    />,
    { wrapper: DeviceIntentTrackingTestWrapper },
  );
}

describe("TrackedDiscoveryErrorState", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("GIVEN an unknown discovery error WHEN rendering THEN it tracks the discovery error page", () => {
    // WHEN
    renderState();

    // THEN
    expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
      expect.objectContaining({ category: PAGE_CONNECT_DEVICE.DiscoveryError }),
      undefined,
    );
  });

  it("GIVEN an unknown discovery error with retry WHEN clicking the retry CTA THEN it tracks the button and calls retry", async () => {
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

  it("GIVEN a non-desktop discovery error WHEN rendering THEN it tracks nothing and renders nothing", () => {
    // WHEN
    const { container } = renderState({
      error: { type: "bluetooth-disabled-promptable" },
    } as unknown as Partial<DiscoveryErrorUIState>);

    // THEN
    expect(container).toBeEmptyDOMElement();
    expect(jest.mocked(TrackScreen)).not.toHaveBeenCalled();
  });
});
