import { renderHook } from "@tests/test-renderer";
import {
  ConnectKnownOrNewDeviceUIStateTypes,
  type ConnectKnownOrNewDeviceUIState,
} from "@ledgerhq/live-dmk-mobile";
import type { Device } from "@ledgerhq/live-dmk-shared";
import { INITIAL_ACTIVE_DEVICE_STATE } from "@features/platform-device-kit";
import { useConnectKnownOrNewDeviceViewModel } from "LLM/components/ConnectKnownOrNewDevice";
import { useActiveDeviceState } from "LLM/components/ActiveDevice";
import { useDeviceStatusEntryViewModel } from "./useDeviceStatusEntryViewModel";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: jest.fn() }),
}));

jest.mock("LLM/components/ConnectKnownOrNewDevice", () => ({
  useConnectKnownOrNewDeviceViewModel: jest.fn(),
}));

jest.mock("LLM/components/ActiveDevice", () => ({
  useActiveDeviceStore: () => null,
  useActiveDeviceState: jest.fn(),
}));

const stax = { id: "stax-id", name: "Stax", transport: "RN_BLE" } as Device;
const onCloseDeviceStateSheet = jest.fn();

const givenState = (state: ConnectKnownOrNewDeviceUIState) => {
  jest.mocked(useConnectKnownOrNewDeviceViewModel).mockReturnValue({
    state,
    devices: [],
    onCloseDeviceStateSheet,
    onCloseErrorSheet: jest.fn(),
  } as unknown as ReturnType<typeof useConnectKnownOrNewDeviceViewModel>);
};

describe("useDeviceStatusEntryViewModel", () => {
  beforeEach(() => {
    jest.mocked(useActiveDeviceState).mockReturnValue(INITIAL_ACTIVE_DEVICE_STATE);
  });

  it("asks the device list to give up on a device after the unreachable delay", () => {
    givenState({ type: ConnectKnownOrNewDeviceUIStateTypes.UnknownError, error: undefined });

    renderHook(() => useDeviceStatusEntryViewModel());

    expect(useConnectKnownOrNewDeviceViewModel).toHaveBeenCalledWith(
      expect.objectContaining({ delays: { unreachable: 8_000 } }),
    );
  });

  it("shows a device that is still looked for as connecting", () => {
    givenState({
      type: ConnectKnownOrNewDeviceUIStateTypes.WaitingForDevice,
      devices: [],
      device: stax,
      showDeviceNotFound: true,
      close: jest.fn(),
    });

    const { result } = renderHook(() => useDeviceStatusEntryViewModel());

    expect(result.current.connection).toEqual(
      expect.objectContaining({ type: "connecting", deviceName: "Stax", isSearching: true }),
    );
  });

  it("shows an unreachable device as failed, with the machine's Retry and the sheet's Cancel", () => {
    const retry = jest.fn();
    givenState({
      type: ConnectKnownOrNewDeviceUIStateTypes.DeviceUnreachable,
      devices: [],
      device: stax,
      retry,
      close: jest.fn(),
    });

    const { result } = renderHook(() => useDeviceStatusEntryViewModel());

    expect(result.current.connection).toEqual({
      type: "failed",
      deviceName: "Stax",
      retry,
      cancel: onCloseDeviceStateSheet,
    });
  });

  it("gives the active device its lock and battery", () => {
    givenState({ type: ConnectKnownOrNewDeviceUIStateTypes.UnknownError, error: undefined });
    const activeStax = { sessionId: "stax-session", name: "Stax", modelId: "stax", type: "BLE" };
    jest.mocked(useActiveDeviceState).mockReturnValue({
      ...INITIAL_ACTIVE_DEVICE_STATE,
      activeSessionId: "stax-session",
      activeDevice: activeStax,
      connectedDevices: [activeStax],
      sessionStatuses: { "stax-session": { isLocked: true, batteryPercent: 10 } },
    } as unknown as ReturnType<typeof useActiveDeviceState>);

    const { result } = renderHook(() => useDeviceStatusEntryViewModel());

    expect(result.current.activeDevice).toEqual(
      expect.objectContaining({ isConnected: true, isLocked: true, batteryPercent: 10 }),
    );
  });

  it("marks the row of the list's active device key and reconnects that row", () => {
    const connect = jest.fn();
    const staxRow = { key: "stax-key", device: stax, status: "available", connect };
    const flexRow = { key: "flex-key", device: { ...stax, id: "flex-id" }, status: "available" };
    jest.mocked(useConnectKnownOrNewDeviceViewModel).mockReturnValue({
      state: {
        type: ConnectKnownOrNewDeviceUIStateTypes.Discovering,
        isPaused: false,
        devices: [staxRow, flexRow],
      },
      devices: [staxRow, flexRow],
      activeDeviceKey: "stax-key",
      onCloseDeviceStateSheet,
      onCloseErrorSheet: jest.fn(),
    } as unknown as ReturnType<typeof useConnectKnownOrNewDeviceViewModel>);

    const { result } = renderHook(() => useDeviceStatusEntryViewModel());
    result.current.onReconnect();

    expect(result.current.rows.map(({ key, isActive }) => ({ key, isActive }))).toEqual([
      { key: "stax-key", isActive: true },
      { key: "flex-key", isActive: false },
    ]);
    expect(connect).toHaveBeenCalled();
  });
});
