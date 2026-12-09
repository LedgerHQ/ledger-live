import React from "react";
import type { DeviceConnectionResult } from "@ledgerhq/live-dmk-shared";
import { render, screen } from "tests/testSetup";

import type { ConnectNewDeviceProps } from "LLD/components/ConnectNewDevice";
import { ConnectNewDeviceToolScreen } from "./ConnectNewDeviceToolScreen";

const mockOnMount = jest.fn();

jest.mock("LLD/components/ConnectNewDevice", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  return {
    ConnectNewDevice: ({ onConnected, onClose, onDeviceNotFound }: ConnectNewDeviceProps) => {
      useEffect(() => {
        mockOnMount();
      }, []);
      return (
        <div data-testid="connect-new-device-stub">
          <button
            type="button"
            onClick={() =>
              onConnected({
                sessionId: "session-1",
                connectedDevice: { name: "Stax 1A2B", modelId: "stax", transport: "WEB-HID" },
              } as unknown as DeviceConnectionResult)
            }
          >
            Connect
          </button>
          <button type="button" onClick={onClose}>
            Close
          </button>
          <button type="button" onClick={onDeviceNotFound}>
            Device not found
          </button>
        </div>
      );
    },
  };
});

const setupTest = async () => {
  const view = render(<ConnectNewDeviceToolScreen />);
  await view.user.click(screen.getByRole("button", { name: "Mount ConnectNewDevice" }));
  return view;
};

describe("ConnectNewDeviceToolScreen", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("GIVEN the tool WHEN it opens THEN it should not mount the connect screen yet", () => {
    // WHEN
    render(<ConnectNewDeviceToolScreen />);

    // THEN
    expect(screen.queryByTestId("connect-new-device-stub")).toBeNull();
    expect(screen.getByTestId("connect-new-device-tool-events")).toHaveTextContent("None yet");
  });

  it("GIVEN the tool WHEN the user mounts the screen THEN it should show it with Restart and Unmount", async () => {
    // WHEN
    await setupTest();

    // THEN
    expect(screen.getByTestId("connect-new-device-stub")).toBeVisible();
    expect(screen.getByRole("button", { name: "Restart" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Unmount" })).toBeVisible();
  });

  it("GIVEN a mounted screen WHEN it connects THEN it should list onConnected and show the result", async () => {
    // GIVEN
    const { user } = await setupTest();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Connect" }));

    // THEN
    expect(screen.getByTestId("connect-new-device-tool-events")).toHaveTextContent("onConnected");
    const result = screen.getByTestId("connect-new-device-tool-result");
    expect(result).toHaveTextContent("session-1");
    expect(result).toHaveTextContent("Stax 1A2B");
    expect(result).toHaveTextContent("WEB-HID");
  });

  it("GIVEN a mounted screen WHEN the user taps I don't see my device THEN it should list onDeviceNotFound", async () => {
    // GIVEN
    const { user } = await setupTest();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Device not found" }));

    // THEN
    expect(screen.getByTestId("connect-new-device-tool-events")).toHaveTextContent(
      "onDeviceNotFound",
    );
    expect(screen.getByTestId("connect-new-device-stub")).toBeVisible();
  });

  it("GIVEN a mounted screen WHEN it closes THEN it should list onClose and unmount the screen", async () => {
    // GIVEN
    const { user } = await setupTest();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Close" }));

    // THEN
    expect(screen.getByTestId("connect-new-device-tool-events")).toHaveTextContent("onClose");
    expect(screen.queryByTestId("connect-new-device-stub")).toBeNull();
    expect(screen.getByRole("button", { name: "Mount ConnectNewDevice" })).toBeVisible();
  });

  it("GIVEN a run with a result WHEN the user restarts THEN it should mount a fresh screen and clear the output", async () => {
    // GIVEN
    const { user } = await setupTest();
    await user.click(screen.getByRole("button", { name: "Connect" }));

    // WHEN
    await user.click(screen.getByRole("button", { name: "Restart" }));

    // THEN
    expect(mockOnMount).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("connect-new-device-tool-events")).toHaveTextContent("None yet");
    expect(screen.queryByTestId("connect-new-device-tool-result")).toBeNull();
  });

  it("GIVEN a mounted screen WHEN the user unmounts it THEN it should remove the screen", async () => {
    // GIVEN
    const { user } = await setupTest();

    // WHEN
    await user.click(screen.getByRole("button", { name: "Unmount" }));

    // THEN
    expect(screen.queryByTestId("connect-new-device-stub")).toBeNull();
    expect(screen.queryByRole("button", { name: "Unmount" })).toBeNull();
  });
});
