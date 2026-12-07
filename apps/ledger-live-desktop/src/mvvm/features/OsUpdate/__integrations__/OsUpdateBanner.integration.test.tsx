// oxlint-disable typescript/consistent-type-assertions
import React from "react";
import { act } from "@testing-library/react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo, DeviceModelInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";
import type { OsUpdate } from "@domain/entity-device-os-update";
import { track } from "@shared/analytics";
import { render, screen } from "tests/testSetup";
import { addDevice, removeDevice } from "~/renderer/actions/devices";
import { OsUpdateBanner } from "../components/OsUpdateBanner";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(() => Promise.resolve()),
}));

const stax: Device = { deviceId: "stax", modelId: DeviceModelId.stax, wired: true };
const nanoX: Device = { deviceId: "nano-x", modelId: DeviceModelId.nanoX, wired: true };
const osUpdate = { finalFirmware: { name: "1.8.0", version: "1.8.0" } } as OsUpdate;
const latestFirmware = { final: { name: "1.8.0" } } as FirmwareUpdateContext;
const lastSeenStax: DeviceModelInfo = {
  modelId: DeviceModelId.stax,
  deviceInfo: { version: "1.7.0" } as DeviceInfo,
  apps: [],
};

function setup({
  devices = [stax],
  osUpdates = [] as OsUpdate[],
  firmware = latestFirmware as FirmwareUpdateContext | null,
  hasCompletedOnboarding = true,
  initialRoute = "/",
} = {}) {
  return render(<OsUpdateBanner placement="portfolio" />, {
    initialRoute,
    initialState: {
      devices: { currentDevice: devices.at(-1) ?? null, devices },
      deviceOsUpdate: { osUpdates, hasBackup: false },
      settings: { hasCompletedOnboarding, lastSeenDevice: lastSeenStax, latestFirmware: firmware },
    },
  });
}

const banner = () => screen.queryByTestId("topbar-os-update-button");

describe("OsUpdateBanner in the top bar", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    ["a device is connected", {}],
    ["no device is connected", { devices: [] }],
    ["another model is connected", { devices: [nanoX] }],
    ["the onboarding is not completed", { hasCompletedOnboarding: false }],
  ])("shows for the last seen firmware when %s", (_, props) => {
    setup(props);

    expect(banner()).toBeVisible();
  });

  it("stays once the device disconnects", () => {
    const { store } = setup();

    act(() => {
      store.dispatch(removeDevice(stax));
    });

    expect(banner()).toBeVisible();
  });

  it("stays when another device replaces the connected one", () => {
    const { store } = setup();

    act(() => {
      store.dispatch(removeDevice(stax));
      store.dispatch(addDevice(nanoX));
    });

    expect(banner()).toBeVisible();
  });

  it("is hidden without a last seen firmware, even with a resolved OS update", () => {
    setup({ firmware: null, osUpdates: [osUpdate] });

    expect(banner()).toBeNull();
  });

  it("tracks the impression on the portfolio", () => {
    setup();

    expect(track).toHaveBeenCalledWith(
      "banner_impression",
      expect.objectContaining({ banner: "OS update", page: "portfolio" }),
    );
  });

  it("does not track the impression outside the portfolio", () => {
    setup({ initialRoute: "/accounts" });

    expect(banner()).toBeVisible();
    expect(track).not.toHaveBeenCalledWith("banner_impression", expect.anything());
  });
});
