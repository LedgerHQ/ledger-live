import React from "react";
import { act, render } from "tests/testSetup";
import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";
import FirmwareUpdate from "../index";

const mockSetDrawer = jest.fn();
jest.mock("~/renderer/drawers/Provider", () => {
  const react = jest.requireActual("react");
  return {
    __esModule: true,
    ...jest.requireActual("~/renderer/drawers/Provider"),
    context: react.createContext({
      setDrawer: (...args: unknown[]) => mockSetDrawer(...args),
    }),
  };
});

const osuDeviceInfo = { version: "1.0.0", isOSU: true, mcuVersion: "1.0" } as DeviceInfo;
const firmware = {
  osu: {},
  final: { name: "2.2.0" },
  shouldFlashMCU: false,
} as FirmwareUpdateContext;

function openedDrawerProps() {
  const [, props] = mockSetDrawer.mock.calls.find(([component]) => component) ?? [];
  return props as {
    onRequestClose: () => void;
    setFirmwareUpdateCompleted: (c: boolean) => void;
    shouldReloadManagerOnCloseIfUpdateRefused: boolean;
  };
}

function renderOsuRecovery(extraProps: { shouldReloadManagerOnUpdateRefused?: boolean } = {}) {
  const onReset = jest.fn();
  const onUpdateCancelled = jest.fn();
  render(
    <FirmwareUpdate
      device={{ deviceId: "id", modelId: DeviceModelId.nanoX } as Device}
      deviceInfo={osuDeviceInfo}
      setPreventResetOnDeviceChange={jest.fn()}
      onReset={onReset}
      onUpdateCancelled={onUpdateCancelled}
      {...extraProps}
      firmware={firmware}
      error={null}
    />,
    { initialState: { settings: { discreetMode: false, devicesModelList: [] } } },
  );
  return { onReset, onUpdateCancelled };
}

describe("FirmwareUpdate drawer closing", () => {
  beforeEach(() => jest.clearAllMocks());

  it("reports a cancelled update when the drawer closes before completion", () => {
    const { onReset, onUpdateCancelled } = renderOsuRecovery();

    act(() => openedDrawerProps().onRequestClose());

    expect(onUpdateCancelled).toHaveBeenCalledTimes(1);
    expect(onReset).not.toHaveBeenCalled();
  });

  it("reloads Manager after a refused update by default", () => {
    renderOsuRecovery();

    expect(openedDrawerProps().shouldReloadManagerOnCloseIfUpdateRefused).toBe(true);
  });

  it("does not reload Manager after a refused update when recovery disables it", () => {
    renderOsuRecovery({ shouldReloadManagerOnUpdateRefused: false });

    expect(openedDrawerProps().shouldReloadManagerOnCloseIfUpdateRefused).toBe(false);
  });

  it("resets and does not report a cancellation when the update completed", () => {
    const { onReset, onUpdateCancelled } = renderOsuRecovery();

    act(() => {
      const props = openedDrawerProps();
      props.setFirmwareUpdateCompleted(true);
      props.onRequestClose();
    });

    expect(onReset).toHaveBeenCalledWith([]);
    expect(onUpdateCancelled).not.toHaveBeenCalled();
  });
});
