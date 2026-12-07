import React from "react";
import { render } from "@testing-library/react";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { LoadingStateType, RetryableStateType } from "@ledgerhq/live-dmk-shared";
import ContextInitializer from "..";
import { ContextInitializerView } from "../ContextInitializerView";
import { buildInitializerDevice } from "../utils/buildInitializerDevice";

jest.mock("../ContextInitializerView", () => ({
  ContextInitializerView: jest.fn(() => null),
}));

jest.mock("../utils/buildInitializerDevice", () => ({
  buildInitializerDevice: jest.fn(),
}));

const mockedView = jest.mocked(ContextInitializerView);
const mockedBuildInitializerDevice = jest.mocked(buildInitializerDevice);

const connectionResult: DeviceConnectionResult = {
  compatDeviceId: "device-id",
  compatDeviceName: "Ledger Nano X",
  compatDeviceWired: false,
  connectedDevice: Object.create(null),
  dmk: Object.create(null),
  sessionId: "session-1",
};

const device = {
  id: "device-id",
  modelId: DeviceModelId.nanoX,
  name: "Ledger Nano X",
  productName: "Ledger Nano X",
  wired: false,
};

describe("ContextInitializer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedBuildInitializerDevice.mockReturnValue(device);
  });

  it("GIVEN a job state, WHEN it renders, THEN it should show that state for the connected device", () => {
    // GIVEN
    const jobState = { type: RetryableStateType.DeviceBusy, retry: jest.fn() } as const;

    // WHEN
    render(
      <ContextInitializer
        jobState={jobState}
        connectionResult={connectionResult}
        onClose={jest.fn()}
      />,
    );

    // THEN
    expect(mockedBuildInitializerDevice).toHaveBeenCalledWith(connectionResult);
    expect(mockedView.mock.calls[0][0]).toMatchObject({ state: jobState, device });
  });

  it("GIVEN no job state yet, WHEN it renders, THEN it should show the loading state", () => {
    // GIVEN / WHEN
    render(
      <ContextInitializer
        jobState={undefined}
        connectionResult={connectionResult}
        onClose={jest.fn()}
      />,
    );

    // THEN
    expect(mockedView.mock.calls[0][0].state).toEqual({ type: LoadingStateType.Loading });
  });

  it("GIVEN an onClose prop, WHEN it renders, THEN it should pass it as the view onCancel prop", () => {
    // GIVEN
    const onClose = jest.fn();

    // WHEN
    render(
      <ContextInitializer
        jobState={undefined}
        connectionResult={connectionResult}
        onClose={onClose}
      />,
    );

    // THEN
    expect(mockedView.mock.calls[0][0].onCancel).toBe(onClose);
  });
});
