import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";
import { act, renderHook } from "tests/testSetup";
import { useFirmwareUpdateHandoverAdapter } from "./useFirmwareUpdateHandoverAdapter";

const firmwareLookup: {
  status: string;
  deviceInfo: DeviceInfo | null;
  firmwareUpdateContext: FirmwareUpdateContext | null;
} = {
  status: "idle",
  deviceInfo: null,
  firmwareUpdateContext: null,
};

const firmwareHookCalls: Array<{ isHookEnabled: boolean }> = [];

jest.mock("@ledgerhq/live-common/deviceSDK/hooks/useGetLatestAvailableFirmware", () => ({
  useGetLatestAvailableFirmware: (input: { isHookEnabled: boolean }) => {
    firmwareHookCalls.push({ isHookEnabled: input.isHookEnabled });
    return { state: firmwareLookup };
  },
}));

const setDrawer = jest.fn();
jest.mock("~/renderer/drawers/Provider", () => ({
  setDrawer: (...args: unknown[]) => setDrawer(...args),
}));

const mockKeepAwake = jest.fn();
jest.mock("~/renderer/hooks/useKeepScreenAwake", () => ({
  useKeepScreenAwake: (enabled: boolean) => mockKeepAwake(enabled),
}));

jest.mock("~/renderer/modals/UpdateFirmwareModal", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("~/renderer/screens/manager/FirmwareUpdate", () => ({
  initialStepId: () => "idCheck",
}));

const delegated = "checks.firmwareUpdateDelegated";

type DrawerProps = {
  onDrawerClose: () => void;
  onRequestClose: () => void;
  setFirmwareUpdateCompleted: (completed: boolean) => void;
};

function nanoDevice(): Device {
  return {
    deviceId: "device-id",
    deviceName: "Nano X",
    modelId: DeviceModelId.nanoX,
    wired: true,
  };
}

function publishAvailableFirmware() {
  firmwareLookup.status = "available-firmware";
  firmwareLookup.deviceInfo = {
    version: "2.2.0",
    isOSU: false,
    mcuVersion: "1.0",
  } as DeviceInfo;
  firmwareLookup.firmwareUpdateContext = {
    osu: {},
    final: { name: "2.3.0" },
    shouldFlashMCU: false,
  } as FirmwareUpdateContext;
}

function renderAdapter(
  initial: { machineState?: string; currentSessionId?: string | null; device?: Device | null } = {},
) {
  const send = jest.fn();
  const onReconnectRequired = jest.fn();
  const props = {
    machineState: initial.machineState ?? delegated,
    currentSessionId:
      initial.currentSessionId === undefined ? "session-1" : initial.currentSessionId,
    device: initial.device === undefined ? nanoDevice() : initial.device,
  };
  const rendered = renderHook(() =>
    useFirmwareUpdateHandoverAdapter({ ...props, send, onReconnectRequired }),
  );
  const rerenderWith = (next: Partial<typeof props>) => {
    Object.assign(props, next);
    rendered.rerender(undefined);
  };
  const openDrawer = () => {
    publishAvailableFirmware();
    rendered.rerender(undefined);
    return setDrawer.mock.calls[0]?.[1] as DrawerProps;
  };
  return { ...rendered, send, onReconnectRequired, rerenderWith, openDrawer };
}

describe("useFirmwareUpdateHandoverAdapter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    firmwareLookup.status = "idle";
    firmwareLookup.deviceInfo = null;
    firmwareLookup.firmwareUpdateContext = null;
    firmwareHookCalls.length = 0;
  });

  it("opens the update drawer for the update a nano held back until setup", () => {
    const { openDrawer } = renderAdapter({
      machineState: "postSetupFirmware.firmwareUpdateDelegated",
    });

    openDrawer();

    expect(setDrawer).toHaveBeenCalledTimes(1);
    expect(mockKeepAwake).toHaveBeenLastCalledWith(true);
  });

  it("closes the handover once when both drawer closes fire", () => {
    const { send, openDrawer } = renderAdapter();
    const drawerProps = openDrawer();

    act(() => {
      drawerProps.onDrawerClose();
      drawerProps.onRequestClose();
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
    expect(setDrawer).toHaveBeenLastCalledWith();
    expect(mockKeepAwake).toHaveBeenLastCalledWith(false);
  });

  it.each(["onDrawerClose", "onRequestClose"] as const)(
    "closes the handover once from %s alone",
    close => {
      const { send, openDrawer } = renderAdapter();
      const drawerProps = openDrawer();

      act(() => {
        drawerProps[close]();
      });

      expect(send).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledWith({
        type: "FIRMWARE_UPDATE_FLOW_CLOSED",
        reason: "userClosed",
      });
    },
  );

  it.each(["error", "no-available-firmware"] as const)(
    "closes the handover without opening the drawer when the lookup returns %s",
    status => {
      const { send, rerender } = renderAdapter();

      firmwareLookup.status = status;
      rerender(undefined);

      expect(send).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledWith({
        type: "FIRMWARE_UPDATE_FLOW_CLOSED",
        reason: "neverOpened",
      });
      expect(setDrawer).not.toHaveBeenCalled();
    },
  );

  it("asks for a new session when the update completed, even while the session is alive", () => {
    const { onReconnectRequired, send, openDrawer } = renderAdapter();
    const drawerProps = openDrawer();

    act(() => drawerProps.setFirmwareUpdateCompleted(true));
    act(() => drawerProps.onDrawerClose());

    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: true });
    expect(send).not.toHaveBeenCalled();
  });

  it("asks for a new session when the user closes the drawer after the session was lost", () => {
    const { onReconnectRequired, send, rerenderWith, openDrawer } = renderAdapter();
    const drawerProps = openDrawer();

    rerenderWith({ currentSessionId: null });
    act(() => drawerProps.onDrawerClose());

    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: false });
    expect(send).not.toHaveBeenCalled();
  });

  it("asks for a new session when no update can be shown and the session is gone", () => {
    const { onReconnectRequired, send, rerender, rerenderWith } = renderAdapter();

    rerenderWith({ currentSessionId: null });
    firmwareLookup.status = "error";
    rerender(undefined);

    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: false });
    expect(send).not.toHaveBeenCalled();
    expect(setDrawer).not.toHaveBeenCalled();
  });

  it("does not report anything when the update completes and the drawer stays open", () => {
    const { send, onReconnectRequired, openDrawer } = renderAdapter();
    const drawerProps = openDrawer();

    act(() => drawerProps.setFirmwareUpdateCompleted(true));

    expect(send).not.toHaveBeenCalled();
    expect(onReconnectRequired).not.toHaveBeenCalled();
    expect(setDrawer).toHaveBeenCalledTimes(1);
  });

  it("closes the drawer when the machine leaves the handover, and ignores its late close", () => {
    const { send, rerenderWith, openDrawer } = renderAdapter();
    const drawerProps = openDrawer();

    rerenderWith({ machineState: "readingState" });

    expect(setDrawer).toHaveBeenLastCalledWith();
    act(() => drawerProps.onDrawerClose());
    expect(send).not.toHaveBeenCalled();
  });

  it("closes the drawer when the host unmounts", () => {
    const { send, unmount, openDrawer } = renderAdapter();
    openDrawer();

    unmount();

    expect(setDrawer).toHaveBeenLastCalledWith();
    expect(send).not.toHaveBeenCalled();
  });

  it("does not look up firmware again when the device returns after the drawer opens", () => {
    const device = nanoDevice();
    const { rerenderWith, openDrawer } = renderAdapter({ device });
    openDrawer();
    expect(setDrawer).toHaveBeenCalledTimes(1);

    rerenderWith({ device: null });
    rerenderWith({ device });

    expect(firmwareHookCalls.at(-1)?.isHookEnabled).toBe(false);
    expect(setDrawer).toHaveBeenCalledTimes(1);
  });

  it("leaves the drawer closed when the firmware metadata is missing", () => {
    const { send, rerender } = renderAdapter();

    firmwareLookup.status = "available-firmware";
    rerender(undefined);

    expect(setDrawer).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});
