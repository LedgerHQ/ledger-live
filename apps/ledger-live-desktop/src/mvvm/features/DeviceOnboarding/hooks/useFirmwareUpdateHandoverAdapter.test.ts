import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { DeviceInfo, FirmwareUpdateContext } from "@ledgerhq/types-live";
import { reconnectTimeoutMs } from "@features/flow-device-onboarding";
import type { DeviceOnboardingConnector } from "@features/platform-device-onboarding";
import { Subject } from "rxjs";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import { createDeviceOnboardingPorts, releaseUnopenedConnection } from "../utils/ports";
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

jest.mock("../utils/ports", () => ({
  createDeviceOnboardingPorts: jest.fn((connection: { sessionId: string }) => ({
    openSession: jest.fn(async () => ({ sessionId: connection.sessionId, deviceModelId: 1 })),
    currentSessionId: () => connection.sessionId,
    closeSession: jest.fn(async () => undefined),
  })),
  releaseUnopenedConnection: jest.fn(async () => undefined),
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
  flags: Parameters<typeof withFlagOverrides>[0] = {},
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
  const rendered = renderHook(
    () =>
      useFirmwareUpdateHandoverAdapter({
        ...props,
        connector,
        send,
        onReconnectRequired,
      }),
    { initialState: withFlagOverrides(flags) },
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

/** The ports the adapter created for the connection with this session id, in creation order. */
function portsCreatedFor(sessionId: string) {
  const mockCreate = createDeviceOnboardingPorts as unknown as jest.Mock;
  const index = mockCreate.mock.calls.findIndex(
    ([connection]) => connection.sessionId === sessionId,
  );
  if (index === -1) return undefined;
  return mockCreate.mock.results[index].value as {
    openSession: jest.Mock;
    closeSession: jest.Mock;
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

  it.each([
    { ldmkOsUpdates: { enabled: true }, deviceOnboardingOsUpdate: { enabled: false } },
    { ldmkOsUpdates: { enabled: false }, deviceOnboardingOsUpdate: { enabled: true } },
    { ldmkOsUpdates: { enabled: true } },
    { deviceOnboardingOsUpdate: { enabled: true } },
  ])("should keep the legacy modal and app restoration for %j", flags => {
    const { openUpdate, updateFlow } = renderAdapter({}, flags);
    openUpdate();
    expect(updateFlow.openFirmwareUpdate).toHaveBeenCalledTimes(1);
  });

  it("asks for a new session when the update flow reports the update done", async () => {
    const { send, onReconnectRequired, openUpdate, updateFlow } = renderAdapter();
    openUpdate();
    const onReturn = updateFlow.openFirmwareUpdate.mock.calls[0][1] as (result: {
      updated: boolean;
    }) => void;

    await act(async () => {
      onReturn({ updated: true });
    });

    expect(send).not.toHaveBeenCalled();
    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: true });
  });

  it("closes the handover without a result when the user leaves the update flow", async () => {
    const { send, onReconnectRequired, openUpdate, updateFlow } = renderAdapter();
    openUpdate();
    const onReturn = updateFlow.openFirmwareUpdate.mock.calls[0][1] as (result: {
      updated: boolean;
    }) => void;

    await act(async () => {
      onReturn({ updated: false });
    });

    expect(onReconnectRequired).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith({
      type: "FIRMWARE_UPDATE_FLOW_CLOSED",
      reason: "userClosed",
    });
  });

  it("passes null device to the update flow when the run session is lost and no replacement exists", () => {
    const { lastUpdateFlowInput } = renderAdapter({ currentSessionId: null });

    expect(lastUpdateFlowInput().device).toBeNull();
  });

  it("waits for the restored session to close before reporting the update flow return", async () => {
    let resolveClose: () => void = () => undefined;
    (createDeviceOnboardingPorts as unknown as jest.Mock).mockImplementationOnce(
      (connection: { sessionId: string }) => ({
        openSession: jest.fn(async () => ({ sessionId: connection.sessionId, deviceModelId: 1 })),
        currentSessionId: () => connection.sessionId,
        closeSession: jest.fn(
          () =>
            new Promise<void>(resolve => {
              resolveClose = resolve;
            }),
        ),
      }),
    );
    const { connections, lastUpdateFlowInput, onReconnectRequired, openUpdate, updateFlow } =
      renderAdapter();
    openUpdate();
    act(() => lastUpdateFlowInput().connect(nanoDevice()));
    await act(async () => {
      connections.next({
        type: "connected",
        connection: { device: nanoDevice(), sessionId: "session-2", dmk: {}, reportedName: null },
      });
    });

    const onReturn = updateFlow.openFirmwareUpdate.mock.calls[0][1] as (result: {
      updated: boolean;
    }) => void;

    await act(async () => {
      onReturn({ updated: true });
    });
    expect(onReconnectRequired).not.toHaveBeenCalled();

    await act(async () => {
      resolveClose();
    });
    expect(onReconnectRequired).toHaveBeenCalledWith({ updated: true });
  });

  it("resets the update flow when the host unmounts", () => {
    const { updateFlow, unmount } = renderAdapter();

    unmount();

    expect(updateFlow.reset).toHaveBeenCalled();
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
    it("opens the session of the device that rebooted and hands it to the flow", async () => {
      const { connector, connections, lastUpdateFlowInput } = renderAdapter();
      const expected = nanoDevice();
      const restored = { ...nanoDevice(), deviceId: "restored-id" };

      act(() => lastUpdateFlowInput().connect(expected));
      expect(connector.connect).toHaveBeenCalledWith({ expectedDevice: expected });

      await act(async () => {
        connections.next({
          type: "connected",
          connection: { device: restored, sessionId: "session-2", dmk: {}, reportedName: null },
        });
      });

      expect(portsCreatedFor("session-2")?.openSession).toHaveBeenCalledTimes(1);
      expect(lastUpdateFlowInput().device).toEqual(restored);
      expect(releaseUnopenedConnection).not.toHaveBeenCalled();
    });

    it("releases a connected device that is not the one that rebooted, and keeps the flow on the expected device", async () => {
      const { connector, connections, lastUpdateFlowInput } = renderAdapter();
      const stax = { ...nanoDevice(), modelId: DeviceModelId.stax, deviceName: "Stax" };
      act(() => lastUpdateFlowInput().connect(nanoDevice()));

      await act(async () => {
        connections.next({
          type: "connected",
          connection: { device: stax, sessionId: "session-2", dmk: {}, reportedName: null },
        });
      });

      expect(lastUpdateFlowInput().device).toEqual(nanoDevice());
      expect(portsCreatedFor("session-2")).toBeUndefined();
      expect(releaseUnopenedConnection).toHaveBeenCalledWith(
        expect.objectContaining({ sessionId: "session-2" }),
      );
      expect(connections.observed).toBe(false);

      // The rejected attempt does not block the next one, which can then connect the expected device.
      act(() => lastUpdateFlowInput().connect(nanoDevice()));
      expect(connector.connect).toHaveBeenCalledTimes(2);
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

    it("ends an attempt that never finds the device at the reconnect timeout, so a retry can connect", () => {
      jest.useFakeTimers();
      try {
        const { connector, connections, lastUpdateFlowInput } = renderAdapter();
        act(() => lastUpdateFlowInput().connect(nanoDevice()));
        expect(connections.observed).toBe(true);

        act(() => {
          jest.advanceTimersByTime(reconnectTimeoutMs);
        });
        expect(connections.observed).toBe(false);

        act(() => lastUpdateFlowInput().connect(nanoDevice()));
        expect(connector.connect).toHaveBeenCalledTimes(2);
      } finally {
        jest.useRealTimers();
      }
    });

    it("keeps an attempt that connected alive past the reconnect timeout", async () => {
      jest.useFakeTimers();
      try {
        const { connections, lastUpdateFlowInput } = renderAdapter();
        act(() => lastUpdateFlowInput().connect(nanoDevice()));
        await act(async () => {
          connections.next({
            type: "connected",
            connection: {
              device: nanoDevice(),
              sessionId: "session-2",
              dmk: {},
              reportedName: null,
            },
          });
        });

        act(() => {
          jest.advanceTimersByTime(reconnectTimeoutMs);
        });

        expect(connections.observed).toBe(true);
      } finally {
        jest.useRealTimers();
      }
    });

    it("keeps one attempt in flight at a time", () => {
      const { connector, lastUpdateFlowInput } = renderAdapter();

      act(() => lastUpdateFlowInput().connect(nanoDevice()));
      act(() => lastUpdateFlowInput().connect(nanoDevice()));

      expect(connector.connect).toHaveBeenCalledTimes(1);
    });

    it("closes the restored session when the flow stops", async () => {
      const { connections, lastUpdateFlowInput, rerenderWith } = renderAdapter();
      act(() => lastUpdateFlowInput().connect(nanoDevice()));
      await act(async () => {
        connections.next({
          type: "connected",
          connection: { device: nanoDevice(), sessionId: "session-2", dmk: {}, reportedName: null },
        });
      });
      const ports = portsCreatedFor("session-2");

      rerenderWith({ machineState: "checks.checksIdle" });

      expect(ports?.closeSession).toHaveBeenCalledTimes(1);
    });

    it("closes a session that finishes opening after the flow stopped", async () => {
      const { connections, lastUpdateFlowInput, unmount } = renderAdapter();
      act(() => lastUpdateFlowInput().connect(nanoDevice()));

      await act(async () => {
        connections.next({
          type: "connected",
          connection: {
            device: nanoDevice(),
            sessionId: "session-late",
            dmk: {},
            reportedName: null,
          },
        });
        unmount();
      });

      expect(portsCreatedFor("session-late")?.closeSession).toHaveBeenCalledTimes(1);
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
