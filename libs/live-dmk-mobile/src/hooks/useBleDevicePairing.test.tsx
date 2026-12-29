import { useBleDevicePairing } from "./useBleDevicePairing";
import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import * as dmkUtils from "./useDeviceManagementKit";
import React from "react";
import { Device } from "@ledgerhq/types-devices";
import { act, render } from "@testing-library/react";
import { Observable } from "rxjs";

const TestComponent: React.FC<{ device: Device; keepOtherSessions?: boolean }> = ({
  device,
  keepOtherSessions,
}) => {
  const { isPaired, pairingError } = useBleDevicePairing({ device, keepOtherSessions });
  return (
    <div>
      <span data-testid="is-paired">{String(isPaired)}</span>
      <span data-testid="pairing-error">{String(pairingError)}</span>
    </div>
  );
};

jest.mock("./useDeviceManagementKit", () => ({
  getDeviceManagementKit: jest.fn(),
  useDeviceManagementKit: jest.fn(),
}));

const dmk = {
  close: jest.fn(),
  getDeviceSessionState: jest.fn(),
  connect: jest.fn(),
};

describe("useBleDevicePairing", () => {
  beforeEach(() => {
    jest
      .mocked(dmkUtils.useDeviceManagementKit)
      .mockReturnValue(dmk as unknown as DeviceManagementKit);
    dmk.close.mockResolvedValue(undefined);
    dmk.getDeviceSessionState.mockReturnValue(new Observable());
    dmk.close.mockClear();
    dmk.connect.mockReset();
  });
  it("should pair a device", async () => {
    // given
    let result: ReturnType<typeof render> | undefined;
    dmk.connect.mockResolvedValue("session");
    const device = { deviceId: "id", deviceName: "name", modelId: "model" };

    // when
    await act(async () => {
      result = render(<TestComponent device={device} />);
    });
    if (!result) {
      throw new Error("Result is undefined");
    }
    const { getByTestId } = result!;
    const isPaired = getByTestId("is-paired");
    const pairingError = getByTestId("pairing-error");

    // then
    expect(isPaired).toHaveTextContent("true");
    expect(pairingError).toHaveTextContent("null");
  });
  it("should set an error", async () => {
    // given
    let result: ReturnType<typeof render> | undefined;
    dmk.connect.mockRejectedValue(new Error("connect error"));
    const device = { deviceId: "id", deviceName: "name", modelId: "model" };

    // when
    await act(async () => {
      result = render(<TestComponent device={device} />);
    });
    if (!result) {
      throw new Error("Result is undefined");
    }
    const { getByTestId } = result!;
    const isPaired = getByTestId("is-paired");
    const pairingError = getByTestId("pairing-error");

    // then
    expect(isPaired).toHaveTextContent("false");
    expect(pairingError).toHaveTextContent("Error: connect error");
  });
  it("ends every session before connecting by default", async () => {
    dmk.connect.mockResolvedValue("session");
    const device = { deviceId: "id", deviceName: "name", modelId: "model" };

    await act(async () => {
      render(<TestComponent device={device} />);
    });

    expect(dmk.close).toHaveBeenCalled();
    expect(dmk.close.mock.invocationCallOrder[0]).toBeLessThan(
      dmk.connect.mock.invocationCallOrder[0],
    );
  });
  it("keeps the other sessions open when asked", async () => {
    dmk.connect.mockResolvedValue("session");
    const device = { deviceId: "id", deviceName: "name", modelId: "model" };

    await act(async () => {
      render(<TestComponent device={device} keepOtherSessions />);
    });

    expect(dmk.close).not.toHaveBeenCalled();
    expect(dmk.connect).toHaveBeenCalled();
  });
});
