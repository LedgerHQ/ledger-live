import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import React from "react";
import { render, screen } from "@tests/test-renderer";
import { SetIntentDuringExecutionError } from "@features/platform-device-intent";
import { DeviceIntentTrackingProvider } from "../utils/DeviceIntentTrackingContext";
import { PAGE_DEVICE_ACTION } from "../utils/trackDeviceIntent";
import { InvalidOperation } from "./InvalidOperation";

const mockedTrackScreen = jest.mocked(TrackScreen);
const mockedTrack = jest.mocked(track);

function renderState(props: Partial<React.ComponentProps<typeof InvalidOperation>> = {}) {
  return render(
    <DeviceIntentTrackingProvider value={{ sourceFlow: "my_ledger" }}>
      <InvalidOperation onClose={jest.fn()} error={null} {...props} />
    </DeviceIntentTrackingProvider>,
  );
}

describe("InvalidOperation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders title, description and the primary Close CTA", () => {
    renderState();

    expect(screen.getByTestId("device-intent-executor-invalid-operation")).toBeVisible();
    expect(screen.getByText("An error occurred")).toBeVisible();
    expect(
      screen.getByText("Try again or contact Ledger Support if the issue continues."),
    ).toBeVisible();
    expect(screen.getByText("Close")).toBeVisible();
  });

  it("invokes onClose when the primary CTA is pressed", async () => {
    const onClose = jest.fn();

    const { user } = renderState({ onClose });

    await user.press(screen.getByText("Close"));

    expect(mockedTrack).toHaveBeenCalledWith("button_clicked", {
      sourceFlow: "my_ledger",
      deviceUxV2: true,
      button: "Close",
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("fires the Device Action - Invalid State page event with sourceFlow and deviceUxV2", () => {
    renderState();

    expect(mockedTrackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        category: PAGE_DEVICE_ACTION.InvalidState,
        sourceFlow: "my_ledger",
        deviceUxV2: true,
      }),
      undefined,
    );
  });

  it("GIVEN a caller that set a new intent during execution, WHEN the screen shows, THEN the page event carries the error name as subError", () => {
    // GIVEN / WHEN
    renderState({ error: new SetIntentDuringExecutionError() });

    // THEN
    expect(mockedTrackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        category: PAGE_DEVICE_ACTION.InvalidState,
        subError: "SetIntentDuringExecutionError",
      }),
      undefined,
    );
  });
});
