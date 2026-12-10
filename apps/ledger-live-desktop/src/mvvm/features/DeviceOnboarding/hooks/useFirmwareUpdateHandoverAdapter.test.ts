import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";
import type { DeviceOnboardingConnector } from "@features/platform-device-onboarding";
import { Subject } from "rxjs";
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

const mockUseUpdateFlow = jest.fn();
jest.mock("./useFirmwareUpdateWithAppsRestore", () => ({
  useFirmwareUpdateWithAppsRestore: (input: unknown) => mockUseUpdateFlow(input),
}));

const delegated = "checks.firmwareUpdateDelegated";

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

function createUpdateFlow() {
  return {
    phase: "idle",
    openFirmwareUpdate: jest.fn(),
    reset: jest.fn(),
    isAllowManagerOpen: false,
    isLocked: false,
    retry: jest.fn(),
    cancel: jest.fn(),
    apps: [],
    listingError: null,
    restoreError: null,
  };
}

function renderAdapter(
  initial: { machineState?: string; currentSessionId?: string | null; device?: Device | null } = {},
) {
  const send = jest.fn();
  const onReconnectRequired = jest.fn();
  const connections = new Subject<unknown>();
  const connector = {
    connect: jest.fn(() => connections),
  } as unknown as DeviceOnboardingConnector<Device> & { connect: jest.Mock };
  const updateFlow = createUpdateFlow();
  mockUseUpdateFlow.mockReturnValue(updateFlow);
  const props = {
    machineState: initial.machineState ?? delegated,
    currentSessionId:
      initial.currentSessionId === undefined ? "session-1" : initial.currentSessionId,
    device: initial.device === undefined ? nanoDevice() : initial.device,
  };
  const rendered = renderHook(() =>
    useFirmwareUpdateHandoverAdapter({
      ...props,
      connector,
      send,
      onReconnectRequired,
    }),
  );
  const rerenderWith = (next: Partial<typeof props>) => {
    Object.assign(props, next);
    rendered.rerender(undefined);
  };
  const openUpdate = () => {
    publishAvailableFirmware();
    rendered.rerender(undefined);
    return updateFlow.openFirmwareUpdate;
  };
  const lastUpdateFlowInput = () =>
    mockUseUpdateFlow.mock.calls[mockUseUpdateFlow.mock.calls.length - 1][0] as {
      device: Device | null;
      connect: (expectedDevice: Device) => void;
    };
  return {
    ...rendered,
    send,
    onReconnectRequired,
    connector,
    connections,
    updateFlow,
    rerenderWith,
    openUpdate,
    lastUpdateFlowInput,
  };
}

describe("useFirmwareUpdateHandoverAdapter", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    firmwareLookup.status = "idle";
    firmwareLookup.deviceInfo = null;
    firmwareLookup.firmwareUpdateContext = null;
    firmwareHookCalls.length = 0;
  });

  it("opens the OS update through the apps restore flow", () => {
    const { openUpdate, updateFlow } = renderAdapter({
      machineState: "postSetupFirmware.firmwareUpdateDelegated",
    });

    openUpdate();

    expect(updateFlow.openFirmwareUpdate).toHaveBeenCalledTimes(1);
    expect(updateFlow.openFirmwareUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        deviceInfo: expect.any(Object),
        firmwareUpdateContext: expect.any(Object),
      }),
      expect.any(Function),
    );
  });

  it("asks for a new session when the update flow reports the update done", () => {
    const { send, onReconnectRequired, openUpdate, updateFlow } = renderAdapter();
    openUpdate();
    const onReturn = updateFlow.openFirmwareUpdate.mock.calls[0][1] as (result: {
      updated: boolean;
    }) => void;

    act(() => onReturn({ updated: true }));

    expect(send).not.toHaveBeenCalled();
    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: true });
  });

  it("closes the handover without a result when the user leaves the update flow", () => {
    const { send, onReconnectRequired, openUpdate, updateFlow } = renderAdapter();
    openUpdate();
    const onReturn = updateFlow.openFirmwareUpdate.mock.calls[0][1] as (result: {
      updated: boolean;
    }) => void;

    act(() => onReturn({ updated: false }));

    expect(onReconnectRequired).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
  });

  it("does not look up firmware again once the update flow is open", () => {
    const { openUpdate } = renderAdapter();

    openUpdate();

    expect(firmwareHookCalls.at(-1)).toEqual({ isHookEnabled: false });
  });

  it("leaves the firmware missing without opening the update flow", () => {
    const { updateFlow, rerenderWith } = renderAdapter();
    firmwareLookup.status = "no-available-firmware";

    rerenderWith({});

    expect(updateFlow.openFirmwareUpdate).not.toHaveBeenCalled();
  });

  it("resets the update flow and stops its reconnections when the machine leaves the handover", () => {
    const { updateFlow, rerenderWith, connector } = renderAdapter();
    const flowInput = mockUseUpdateFlow.mock.calls.at(-1)?.[0] as {
      connect: (expectedDevice: Device) => void;
    };
    act(() => flowInput.connect(nanoDevice()));
    expect(connector.connect).toHaveBeenCalledTimes(1);

    rerenderWith({ machineState: "checks.checksIdle" });

    expect(updateFlow.reset).toHaveBeenCalled();
  });

  describe("reconnections of the apps restore", () => {
    it("connects the expected device through the connector and hands the restored device to the flow", () => {
      const { connector, connections, lastUpdateFlowInput } = renderAdapter();
      const expected = nanoDevice();
      const restored = { ...nanoDevice(), deviceId: "restored-id" };

      act(() => lastUpdateFlowInput().connect(expected));
      expect(connector.connect).toHaveBeenCalledWith({ expectedDevice: expected });

      act(() =>
        connections.next({
          type: "connected",
          connection: { device: restored, sessionId: "session-2" },
        }),
      );

      expect(lastUpdateFlowInput().device).toEqual(restored);
      expect(connections.observed).toBe(true);
    });

    it("ignores a connected device that is not the one that rebooted", () => {
      const { connections, lastUpdateFlowInput } = renderAdapter();
      act(() => lastUpdateFlowInput().connect(nanoDevice()));

      act(() =>
        connections.next({
          type: "connected",
          connection: {
            device: { ...nanoDevice(), modelId: DeviceModelId.stax, deviceName: "Stax" },
            sessionId: "session-2",
          },
        }),
      );

      expect(lastUpdateFlowInput().device).toEqual(nanoDevice());
    });

    it("drops a failed attempt, so the next one can connect", () => {
      const { connector, connections, lastUpdateFlowInput } = renderAdapter();
      act(() => lastUpdateFlowInput().connect(nanoDevice()));
      expect(connections.observed).toBe(true);

      act(() => connections.next({ type: "failed", reason: "no-known-device" }));
      expect(connections.observed).toBe(false);

      act(() => lastUpdateFlowInput().connect(nanoDevice()));
      expect(connector.connect).toHaveBeenCalledTimes(2);
    });

    it("keeps one attempt in flight at a time", () => {
      const { connector, lastUpdateFlowInput } = renderAdapter();

      act(() => lastUpdateFlowInput().connect(nanoDevice()));
      act(() => lastUpdateFlowInput().connect(nanoDevice()));

      expect(connector.connect).toHaveBeenCalledTimes(1);
    });

    it("unsubscribes the reconnections when the host unmounts", () => {
      const { connections, lastUpdateFlowInput, unmount } = renderAdapter();
      act(() => lastUpdateFlowInput().connect(nanoDevice()));
      expect(connections.observed).toBe(true);

      unmount();

      expect(connections.observed).toBe(false);
    });
  });
});
