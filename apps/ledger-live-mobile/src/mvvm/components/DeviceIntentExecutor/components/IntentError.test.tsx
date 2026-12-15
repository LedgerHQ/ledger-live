import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import React from "react";
import { render, screen } from "@tests/test-renderer";
import {
  type ConnectedDevice,
  DeviceModelId as DMKDeviceModelId,
  SecureChannelError,
  SecureChannelErrorType,
} from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { DeviceIntentTrackingProvider } from "../utils/DeviceIntentTrackingContext";
import { PAGE_DEVICE_ACTION } from "../utils/trackDeviceIntent";
import { IntentError } from "./IntentError";

const mockedTrackScreen = jest.mocked(TrackScreen);
const mockedTrack = jest.mocked(track);

const device = {
  id: "device-id",
  name: "Ledger Stax",
  modelId: DMKDeviceModelId.STAX,
  sessionId: "session-id",
  type: "BLE",
  transport: "ble",
} as ConnectedDevice;

function renderState(props: Partial<React.ComponentProps<typeof IntentError>> = {}) {
  return render(
    <DeviceIntentTrackingProvider value={{ sourceFlow: "my_ledger" }}>
      <IntentError
        device={device}
        error={new Error("job failed")}
        onRetry={jest.fn()}
        onClose={jest.fn()}
        {...props}
      />
    </DeviceIntentTrackingProvider>,
  );
}

describe("IntentError", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders title, description and the primary Retry / secondary Close CTAs", () => {
    renderState();

    expect(screen.getByTestId("device-intent-executor-intent-error")).toBeVisible();
    expect(screen.getByText("job failed")).toBeVisible();
    expect(
      screen.getByText(
        "Something went wrong. Please retry. If the problem persists, please save your logs using the button below and provide them to Ledger Support.",
      ),
    ).toBeVisible();
    expect(screen.getByText("Retry")).toBeVisible();
    expect(screen.getByText("Close")).toBeVisible();
  });

  it("falls back to the generic i18n title/description when the error is not translatable", () => {
    renderState({ error: "not-an-error" });

    expect(screen.getByTestId("device-intent-executor-intent-error")).toBeVisible();
    expect(screen.getByText("Unknown error")).toBeVisible();
    expect(
      screen.getByText("Try again or contact Ledger support if the issue continues."),
    ).toBeVisible();
  });

  it("invokes onRetry when the primary CTA is pressed", async () => {
    const onRetry = jest.fn();
    const onClose = jest.fn();

    const { user } = renderState({ onRetry, onClose });

    await user.press(screen.getByText("Retry"));

    expect(mockedTrack).toHaveBeenCalledWith("button_clicked", {
      sourceFlow: "my_ledger",
      deviceUxV2: true,
      modelId: DeviceModelId.stax,
      transport: "ble",
      button: "Retry",
    });
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("invokes onClose when the secondary CTA is pressed", async () => {
    const onRetry = jest.fn();
    const onClose = jest.fn();

    const { user } = renderState({ onRetry, onClose });

    await user.press(screen.getByText("Close"));

    expect(mockedTrack).toHaveBeenCalledWith("button_clicked", {
      sourceFlow: "my_ledger",
      deviceUxV2: true,
      modelId: DeviceModelId.stax,
      transport: "ble",
      button: "Close",
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("fires the Device Action - Unknown Intent Error page event with sourceFlow, deviceUxV2, modelId and transport", () => {
    renderState();

    expect(mockedTrackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        category: PAGE_DEVICE_ACTION.UnknownIntentError,
        sourceFlow: "my_ledger",
        deviceUxV2: true,
        modelId: DeviceModelId.stax,
        transport: "ble",
      }),
      undefined,
    );
  });

  it("GIVEN a job that failed with a DMK error, WHEN the screen shows, THEN the page event carries its tag as subError", () => {
    // GIVEN / WHEN
    renderState({ error: { _tag: "DeviceDisconnectedWhileSendingError" } });

    // THEN
    expect(mockedTrackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        category: PAGE_DEVICE_ACTION.UnknownIntentError,
        subError: "DeviceDisconnectedWhileSendingError",
      }),
      undefined,
    );
  });

  it("GIVEN a job that failed with a secure channel error, WHEN the screen shows, THEN the page event carries its cause as subErrorCause", () => {
    // GIVEN
    const error = new SecureChannelError(
      "Invalid bulk data received",
      SecureChannelErrorType.InvalidServerData,
    );

    // WHEN
    renderState({ error });

    // THEN
    expect(mockedTrackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        category: PAGE_DEVICE_ACTION.UnknownIntentError,
        subError: "SecureChannelError",
        subErrorCause: "InvalidServerData",
      }),
      undefined,
    );
  });
});
