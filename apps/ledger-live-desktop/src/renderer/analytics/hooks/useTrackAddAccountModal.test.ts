import { renderHook } from "@testing-library/react";
import { UseTrackAddAccountModal, useTrackAddAccountModal } from "./useTrackAddAccountModal";
import { track } from "@shared/analytics";
import {
  CantOpenDevice,
  LockedDeviceError,
  TransportRaceCondition,
  TransportError,
} from "@ledgerhq/hw-transport/errors";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import type { Device } from "@ledgerhq/types-devices";
import { CONNECTION_TYPES, HOOKS_TRACKING_LOCATIONS } from "./variables";
import { LEGACY_ADD_ACCOUNT_FLOW } from "~/renderer/analytics/addAccountFlow";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

describe("useTrackAddAccountModal", () => {
  const deviceMock: Device = {
    modelId: "europa",
    wired: false,
  };

  const defaultArgs: UseTrackAddAccountModal = {
    location: HOOKS_TRACKING_LOCATIONS.addAccountModal,
    requestOpenApp: "Bitcoin",
    device: deviceMock,
    error: null,
    isTrackingEnabled: true,
    userMustConnectDevice: null,
    isLocked: null,
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should track "Connection failed" if error is CantOpenDevice', () => {
    renderHook(() =>
      useTrackAddAccountModal({
        ...defaultArgs,
        error: new CantOpenDevice(),
      }),
    );

    expect(track).toHaveBeenCalledWith(
      "Connection failed",
      expect.objectContaining({
        deviceType: "europa",
        connectionType: CONNECTION_TYPES.BLE,
        platform: "LLD",
        page: HOOKS_TRACKING_LOCATIONS.addAccountModal,
        addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
      }),
      { mandatory: true },
    );
  });

  it('should track "Open app denied" if there was a previous "requestOpenApp" and now the error is UserRefusedOnDevice', () => {
    const { rerender } = renderHook(props => useTrackAddAccountModal(props), {
      initialProps: {
        ...defaultArgs,
        requestOpenApp: "Bitcoin",
      },
    });

    rerender({
      ...defaultArgs,
      //@ts-expect-error requestOpenApp should be a string
      requestOpenApp: null,
      error: new UserRefusedOnDevice(),
    });

    expect(track).toHaveBeenCalledWith(
      "Open app denied",
      expect.objectContaining({
        deviceType: "europa",
        connectionType: CONNECTION_TYPES.BLE,
        platform: "LLD",
        page: HOOKS_TRACKING_LOCATIONS.addAccountModal,
        addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
      }),
      { mandatory: true },
    );
  });

  it('should track "Device connection lost" if userMustConnectDevice is true', () => {
    renderHook(() =>
      useTrackAddAccountModal({
        ...defaultArgs,
        userMustConnectDevice: true,
      }),
    );

    expect(track).toHaveBeenCalledWith(
      "Device connection lost",
      expect.objectContaining({
        deviceType: "europa",
        connectionType: CONNECTION_TYPES.BLE,
        platform: "LLD",
        page: HOOKS_TRACKING_LOCATIONS.addAccountModal,
        addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
      }),
      { mandatory: true },
    );
  });

  it('should track "Device locked" if isLocked is true', () => {
    renderHook(() =>
      useTrackAddAccountModal({
        ...defaultArgs,
        isLocked: true,
      }),
    );

    expect(track).toHaveBeenCalledWith(
      "Device locked",
      expect.objectContaining({
        deviceType: "europa",
        connectionType: CONNECTION_TYPES.BLE,
        platform: "LLD",
        page: HOOKS_TRACKING_LOCATIONS.addAccountModal,
        addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
      }),
      { mandatory: true },
    );
  });

  it('should track "Device locked" if error is LockedDeviceError', () => {
    renderHook(() =>
      useTrackAddAccountModal({
        ...defaultArgs,
        error: new LockedDeviceError(),
      }),
    );

    expect(track).toHaveBeenCalledWith(
      "Device locked",
      expect.objectContaining({
        deviceType: "europa",
        connectionType: CONNECTION_TYPES.BLE,
        platform: "LLD",
        page: HOOKS_TRACKING_LOCATIONS.addAccountModal,
        addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
      }),
      { mandatory: true },
    );
  });

  it("should use the previous device if the current device is undefined on subsequent renders", () => {
    const { rerender } = renderHook(props => useTrackAddAccountModal(props), {
      initialProps: {
        ...defaultArgs,
        device: { modelId: "europa", wired: true },
      },
    });

    rerender({
      ...defaultArgs,
      // @ts-expect-error device should be a Device
      device: undefined,
      error: new CantOpenDevice(),
    });

    expect(track).toHaveBeenCalledWith(
      "Connection failed",
      expect.objectContaining({
        deviceType: "europa",
        connectionType: CONNECTION_TYPES.USB,
        platform: "LLD",
        page: HOOKS_TRACKING_LOCATIONS.addAccountModal,
        addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
      }),
      { mandatory: true },
    );
  });

  it("should not track if location is not HOOKS_TRACKING_LOCATIONS.addAccountModal", () => {
    renderHook(() =>
      useTrackAddAccountModal({
        ...defaultArgs,
        //@ts-expect-error location should be HOOKS_TRACKING_LOCATIONS enum
        location: "NOT Add account",
      }),
    );

    expect(track).not.toHaveBeenCalled();
  });

  it("should include correct connection type based on device.wired", () => {
    const wiredDeviceMock = { ...deviceMock, wired: true };

    renderHook((props: UseTrackAddAccountModal) => useTrackAddAccountModal(props), {
      initialProps: {
        ...defaultArgs,
        device: wiredDeviceMock,
        error: new LockedDeviceError(),
      },
    });

    expect(track).toHaveBeenCalledWith(
      "Device locked",
      expect.objectContaining({
        deviceType: "europa",
        connectionType: CONNECTION_TYPES.USB,
        platform: "LLD",
        page: HOOKS_TRACKING_LOCATIONS.addAccountModal,
        addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
      }),
      { mandatory: true },
    );
  });

  it('should track "Transport race condition" if error is TransportRaceCondition', () => {
    renderHook(() =>
      useTrackAddAccountModal({
        ...defaultArgs,
        error: new TransportRaceCondition(),
      }),
    );

    expect(track).toHaveBeenCalledWith(
      "Transport race condition",
      expect.objectContaining({
        deviceType: "europa",
        connectionType: CONNECTION_TYPES.BLE,
        platform: "LLD",
        page: HOOKS_TRACKING_LOCATIONS.addAccountModal,
        addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
      }),
      { mandatory: true },
    );
  });

  it('should track "Transport error" if error is TransportError', () => {
    renderHook(() =>
      useTrackAddAccountModal({
        ...defaultArgs,
        error: new TransportError("test", "test"),
      }),
    );

    expect(track).toHaveBeenCalledWith(
      "Transport error",
      expect.objectContaining({
        deviceType: "europa",
        connectionType: CONNECTION_TYPES.BLE,
        platform: "LLD",
        page: HOOKS_TRACKING_LOCATIONS.addAccountModal,
        addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
      }),
      { mandatory: true },
    );
  });
});
