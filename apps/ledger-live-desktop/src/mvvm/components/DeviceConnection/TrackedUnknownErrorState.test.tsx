import React from "react";
import { ConnectDeviceUIStateTypes } from "@ledgerhq/live-dmk-desktop";
import { screen } from "@testing-library/react";
import { render } from "tests/testSetup";
import { TrackScreen } from "@shared/analytics-react";

import { PAGE_CONNECT_DEVICE } from "LLD/components/DeviceIntentExecutor/utils/trackDeviceIntent";
import { DeviceIntentTrackingTestWrapper } from "LLD/components/DeviceIntentExecutor/Connection/testUtils";
import { TrackedUnknownErrorState } from "./TrackedUnknownErrorState";

jest.mock("@shared/analytics-react", () => ({
  ...jest.requireActual("@shared/analytics-react"),
  TrackScreen: jest.fn(() => null),
}));

const mockedTrackScreen = jest.mocked(TrackScreen);

function renderState(error: unknown = new Error("boom")) {
  return render(
    <TrackedUnknownErrorState state={{ type: ConnectDeviceUIStateTypes.UnknownError, error }} />,
    { wrapper: DeviceIntentTrackingTestWrapper },
  );
}

describe("TrackedUnknownErrorState", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("GIVEN an unexpected error escapes WHEN rendering THEN it shows the generic intent error copy", () => {
    // WHEN
    renderState();

    // THEN
    expect(screen.getByText("Unknown error")).toBeVisible();
  });

  it("GIVEN an unexpected DMK error WHEN rendering THEN it tracks the page with the error tag as subError", () => {
    // WHEN
    renderState({ _tag: "TransportNotSupportedError" });

    // THEN
    expect(mockedTrackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        category: PAGE_CONNECT_DEVICE.UnknownError,
        subError: "TransportNotSupportedError",
        deviceUxV2: true,
      }),
      undefined,
    );
  });
});
