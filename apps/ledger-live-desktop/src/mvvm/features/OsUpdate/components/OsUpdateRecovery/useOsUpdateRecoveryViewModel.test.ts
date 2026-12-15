import { Subject } from "rxjs";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { OsUpdateFlowMode } from "@features/flow-device-os-update";
import { act, renderHook, waitFor } from "tests/testSetup";
import { useOsUpdateRecoveryViewModel } from "./useOsUpdateRecoveryViewModel";

const calls: string[] = [];

const usbSession = { sessionId: "session-1", type: "USB" };
const mockDmk = {
  listConnectedDevices: jest.fn(() => [usbSession]),
  listenToAvailableDevices: jest.fn(),
  connect: jest.fn(),
  disconnect: jest.fn(async () => {
    calls.push("disconnect");
  }),
};

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => mockDmk,
}));

function pendingConnection() {
  let complete!: (sessionId: string) => void;
  const connection = new Promise<string>(resolve => (complete = resolve));
  return { connection, complete };
}

const device: Device = { deviceId: "device-1", modelId: DeviceModelId.stax, wired: true };

describe("useOsUpdateRecoveryViewModel", () => {
  beforeEach(() => {
    calls.length = 0;
    jest.clearAllMocks();
    mockDmk.listConnectedDevices.mockReturnValue([usbSession]);
  });

  it("disconnects the recovery session before handing the device back", async () => {
    const onDone = jest.fn(() => calls.push("done"));
    const { result } = renderHook(() =>
      useOsUpdateRecoveryViewModel({ device, mode: OsUpdateFlowMode.BOOTLOADER_REPAIR, onDone }),
    );
    await waitFor(() => expect(result.current.isSessionReady).toBe(true));

    await act(() => result.current.onDone());

    expect(mockDmk.disconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
    expect(calls).toEqual(["disconnect", "done"]);
  });

  it("tells the caller it is gone once it unmounts, even without leaving", () => {
    const onDismiss = jest.fn();
    const { unmount } = renderHook(() =>
      useOsUpdateRecoveryViewModel({
        device,
        mode: OsUpdateFlowMode.OSU_RESUME,
        onDone: jest.fn(),
        onDismiss,
      }),
    );
    expect(onDismiss).not.toHaveBeenCalled();

    unmount();

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("disconnects the recovery session when it unmounts without leaving", async () => {
    const { result, unmount } = renderHook(() =>
      useOsUpdateRecoveryViewModel({
        device,
        mode: OsUpdateFlowMode.OSU_RESUME,
        onDone: jest.fn(),
      }),
    );
    await waitFor(() => expect(result.current.isSessionReady).toBe(true));

    unmount();

    expect(mockDmk.disconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
  });

  it("disconnects only its own session when it connects after the recovery unmounted", async () => {
    mockDmk.listConnectedDevices.mockReturnValue([]);
    const availableDevices = new Subject<unknown[]>();
    mockDmk.listenToAvailableDevices.mockReturnValue(availableDevices);
    const { connection, complete: finishConnect } = pendingConnection();
    mockDmk.connect.mockReturnValue(connection);
    const onDone = jest.fn();
    const { unmount } = renderHook(() =>
      useOsUpdateRecoveryViewModel({ device, mode: OsUpdateFlowMode.OSU_RESUME, onDone }),
    );
    availableDevices.next([{ id: "device-1" }]);
    await waitFor(() => expect(mockDmk.connect).toHaveBeenCalled());

    unmount();
    const nextScreenSession = { sessionId: "next-screen-session", type: "USB" };
    mockDmk.listConnectedDevices.mockReturnValue([usbSession, nextScreenSession]);
    await act(async () => finishConnect("session-1"));

    expect(mockDmk.disconnect).toHaveBeenCalledWith({ sessionId: "session-1" });
    expect(mockDmk.disconnect).not.toHaveBeenCalledWith({ sessionId: "next-screen-session" });
    expect(onDone).not.toHaveBeenCalled();
  });

  it("disconnects a session the flow reconnects after a reboot once the recovery unmounted", async () => {
    const { result, unmount } = renderHook(() =>
      useOsUpdateRecoveryViewModel({
        device,
        mode: OsUpdateFlowMode.BOOTLOADER_REPAIR,
        onDone: jest.fn(),
      }),
    );
    await waitFor(() => expect(result.current.isSessionReady).toBe(true));
    const { connection, complete: finishReconnect } = pendingConnection();
    mockDmk.connect.mockReturnValue(connection);
    const reconnection = result.current.ports.dmk.connect({ device: { id: "device-1" } } as never);

    unmount();
    mockDmk.disconnect.mockClear();
    await act(async () => {
      finishReconnect("rebooted-session");
      await reconnection;
    });

    expect(mockDmk.disconnect).toHaveBeenCalledWith({ sessionId: "rebooted-session" });
  });

  it("stops discovering a device once the recovery unmounted", () => {
    mockDmk.listConnectedDevices.mockReturnValue([]);
    const availableDevices = new Subject<unknown[]>();
    mockDmk.listenToAvailableDevices.mockReturnValue(availableDevices);
    const { unmount } = renderHook(() =>
      useOsUpdateRecoveryViewModel({
        device,
        mode: OsUpdateFlowMode.OSU_RESUME,
        onDone: jest.fn(),
      }),
    );

    unmount();

    expect(availableDevices.observed).toBe(false);
  });
});
