import { DeviceModelId, type DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { OnboardingStep } from "@features/platform-device-onboarding";
import * as liveDmkMobile from "@ledgerhq/live-dmk-mobile";
import {
  ConnectDeviceUIStateTypes,
  ConnectionErrorTypes,
  rnBleTransportIdentifier,
} from "@ledgerhq/live-dmk-mobile";
import { Observable } from "rxjs";
import type { KnownDevice } from "@ledgerhq/live-dmk-shared";
import { DeviceModelId as LedgerDeviceModelId } from "@ledgerhq/types-devices";
import { act, renderHook, waitFor, withFlagOverrides } from "@tests/test-renderer";
import { useDeviceOnboardingToolSession } from "LLM/features/DevTools/DeviceOnboarding/useDeviceOnboardingTool";
import { createScriptedTestDevice } from "LLM/features/DeviceOnboarding/testing/scriptedTestDevice";
import { knownStax } from "LLM/features/DeviceOnboarding/testing/testDevice";

type HandoverProps = {
  onReconnectRequired: () => void;
};

function mockUseFirmwareUpdateHandover(props: HandoverProps) {
  mockUseFirmwareUpdateHandover.latest = props;
  return { close: jest.fn() };
}
mockUseFirmwareUpdateHandover.latest = null as HandoverProps | null;

jest.mock("./useFirmwareUpdateHandoverAdapter", () => ({
  ...jest.requireActual<typeof import("./useFirmwareUpdateHandoverAdapter")>(
    "./useFirmwareUpdateHandoverAdapter",
  ),
  useFirmwareUpdateHandoverAdapter: (props: HandoverProps) => mockUseFirmwareUpdateHandover(props),
}));

jest.mock("@ledgerhq/live-dmk-mobile", () => {
  const actual = jest.requireActual<typeof import("@ledgerhq/live-dmk-mobile")>(
    "@ledgerhq/live-dmk-mobile",
  );
  return { ...actual, connectDevice: jest.fn(actual.connectDevice) };
});

jest.mock("./useLeaveOnboarding", () => ({
  useLeaveOnboarding: () => jest.fn(),
}));

describe("useDeviceOnboarding reconnect after an OS update", () => {
  beforeEach(() => {
    mockUseFirmwareUpdateHandover.latest = null;
  });

  it("disconnects the old session before opening a new one, and watches it only once it returns", async () => {
    const device = createScriptedTestDevice();
    const calls: string[] = [];
    const { result, rerender } = renderHook(
      () => useOnboardingWithTool({ dmk: device.dmk, knownDevices: [knownStax], offerSync: false }),
      {
        overrideInitialState: withFlagOverrides({
          deviceOnboarding: { enabled: true, params: { connectUnseededDevice: true } },
        }),
      },
    );
    await connectStax(result, device);

    const disconnect = jest.fn(async ({ sessionId }: { sessionId: string }) => {
      calls.push(`disconnect:${sessionId}`);
    });
    device.dmk.disconnect = disconnect as DeviceManagementKit["disconnect"];
    device.dmk.listConnectedDevices = (() => {
      calls.push("list");
      return [];
    }) as DeviceManagementKit["listConnectedDevices"];
    device.setSession("session-2");
    device.show();

    act(() => {
      mockUseFirmwareUpdateHandover.latest?.onReconnectRequired();
    });
    rerender(undefined as never);

    await waitFor(() => expect(result.current.device?.sessionId).toBe("session-2"));
    expect(calls.indexOf("disconnect:session-1")).toBeLessThan(calls.indexOf("list"));
    expect(result.current.error).toBeNull();
    expect(result.current.log.some(row => row.event?.type === "SESSION_READY")).toBe(true);

    act(() => device.unplug());
    await waitFor(() => expect(lostTransport(result.current.log)).toBe(true));
    const readyAt = result.current.log.findIndex(row => row.event?.type === "SESSION_READY");
    const lostAt = result.current.log.findIndex(row => row.event?.type === "TRANSPORT_LOST");
    expect(readyAt).toBeGreaterThanOrEqual(0);
    expect(readyAt).toBeLessThan(lostAt);
  });

  it("reconnects to the updated device only, not to another known device", async () => {
    const device = createScriptedTestDevice();
    const otherKnownDevice: KnownDevice = {
      id: "other-id",
      name: "Ledger Nano X",
      transport: rnBleTransportIdentifier,
      deviceModelId: LedgerDeviceModelId.nanoX,
    };
    const { result, rerender } = renderHook(
      () =>
        useOnboardingWithTool({
          dmk: device.dmk,
          knownDevices: [otherKnownDevice, knownStax],
          offerSync: false,
        }),
      {
        overrideInitialState: withFlagOverrides({
          deviceOnboarding: { enabled: true, params: { connectUnseededDevice: true } },
        }),
      },
    );
    await connectStax(result, device);
    const connectDevice = jest.mocked(liveDmkMobile.connectDevice);
    connectDevice.mockClear();

    device.dmk.disconnect = jest.fn(async () => undefined) as DeviceManagementKit["disconnect"];
    device.dmk.listConnectedDevices = (() => []) as DeviceManagementKit["listConnectedDevices"];
    device.setSession("session-2");
    device.show();
    act(() => {
      mockUseFirmwareUpdateHandover.latest?.onReconnectRequired();
    });
    rerender(undefined as never);

    await waitFor(() => expect(connectDevice).toHaveBeenCalled());
    expect(connectDevice.mock.calls[0][0].knownDevices).toEqual([knownStax]);
  });

  it("stops restricting the connection to the updated device once the onboarding is reset", async () => {
    const device = createScriptedTestDevice();
    const otherKnownDevice: KnownDevice = {
      id: "other-id",
      name: "Ledger Nano X",
      transport: rnBleTransportIdentifier,
      deviceModelId: LedgerDeviceModelId.nanoX,
    };
    const knownDevices = [otherKnownDevice, knownStax];
    const { result, rerender } = renderHook(
      () => useOnboardingWithTool({ dmk: device.dmk, knownDevices, offerSync: false }),
      {
        overrideInitialState: withFlagOverrides({
          deviceOnboarding: { enabled: true, params: { connectUnseededDevice: true } },
        }),
      },
    );
    await connectStax(result, device);
    const connectDevice = jest.mocked(liveDmkMobile.connectDevice);

    device.dmk.disconnect = jest.fn(
      () => new Promise<void>(() => undefined),
    ) as DeviceManagementKit["disconnect"];
    act(() => {
      mockUseFirmwareUpdateHandover.latest?.onReconnectRequired();
    });
    rerender(undefined as never);

    act(() => result.current.reset());
    connectDevice.mockClear();
    act(() => result.current.connect());

    expect(connectDevice.mock.calls[0][0].knownDevices).toEqual(knownDevices);
  });

  it("opens a new connection after the update even when an earlier connection error left a retry behind", async () => {
    const device = createScriptedTestDevice();
    const { result, rerender } = renderHook(
      () => useOnboardingWithTool({ dmk: device.dmk, knownDevices: [knownStax], offerSync: false }),
      {
        overrideInitialState: withFlagOverrides({
          deviceOnboarding: { enabled: true, params: { connectUnseededDevice: true } },
        }),
      },
    );
    await connectStax(result, device);
    const connectDevice = jest.mocked(liveDmkMobile.connectDevice);
    const staleRetry = jest.fn();
    connectDevice.mockImplementationOnce(
      () =>
        new Observable(subscriber => {
          subscriber.next({
            type: ConnectDeviceUIStateTypes.ConnectionError,
            error: { type: ConnectionErrorTypes.BlePairingRefused },
            device: knownStax,
            ignore: jest.fn(),
            retry: staleRetry,
          });
        }),
    );
    act(() => result.current.connect());
    await waitFor(() => expect(result.current.error).toBe(ConnectionErrorTypes.BlePairingRefused));
    connectDevice.mockClear();

    device.dmk.disconnect = jest.fn(async () => undefined) as DeviceManagementKit["disconnect"];
    device.dmk.listConnectedDevices = (() => []) as DeviceManagementKit["listConnectedDevices"];
    device.setSession("session-2");
    device.show();
    act(() => {
      mockUseFirmwareUpdateHandover.latest?.onReconnectRequired();
    });
    rerender(undefined as never);

    await waitFor(() => expect(connectDevice).toHaveBeenCalled());
    expect(staleRetry).not.toHaveBeenCalled();
  });

  it("shows an error when the original session is still the only connected device", async () => {
    const device = createScriptedTestDevice();
    const { result, rerender } = renderHook(
      () => useOnboardingWithTool({ dmk: device.dmk, knownDevices: [knownStax], offerSync: false }),
      {
        overrideInitialState: withFlagOverrides({
          deviceOnboarding: { enabled: true, params: { connectUnseededDevice: true } },
        }),
      },
    );
    await connectStax(result, device);

    device.dmk.disconnect = jest.fn(async () => undefined) as DeviceManagementKit["disconnect"];
    device.dmk.listConnectedDevices = (() => [
      { sessionId: device.sessionId },
    ]) as DeviceManagementKit["listConnectedDevices"];

    act(() => {
      mockUseFirmwareUpdateHandover.latest?.onReconnectRequired();
    });
    rerender(undefined as never);

    await waitFor(() => expect(result.current.error).toBe("Unable to reconnect to the device"));
    expect(result.current.device).toBeNull();
    expect(result.current.state).toBe("awaitingSessionAfterFirmwareUpdate");

    device.setSession("session-2");
    device.dmk.listConnectedDevices = (() => []) as DeviceManagementKit["listConnectedDevices"];
    device.show();
    act(() => result.current.connect());

    await waitFor(() => expect(result.current.device?.sessionId).toBe("session-2"));
    expect(result.current.error).toBeNull();
    act(() => device.unplug());
    await waitFor(() => expect(lostTransport(result.current.log)).toBe(true));
  });

  it("shows an error when another device is the only connected device", async () => {
    const device = createScriptedTestDevice();
    const { result, rerender } = renderHook(
      () => useOnboardingWithTool({ dmk: device.dmk, knownDevices: [knownStax], offerSync: false }),
      {
        overrideInitialState: withFlagOverrides({
          deviceOnboarding: { enabled: true, params: { connectUnseededDevice: true } },
        }),
      },
    );
    await connectStax(result, device);

    const disconnect = jest.fn(async () => undefined);
    device.dmk.disconnect = disconnect as DeviceManagementKit["disconnect"];
    device.dmk.listConnectedDevices = (() => [
      { sessionId: "session-other" },
    ]) as DeviceManagementKit["listConnectedDevices"];
    device.dmk.getConnectedDevice = (() => ({
      id: "other-id",
      name: "Ledger Nano X",
      type: "BLE",
      sessionId: "session-other",
      modelId: DeviceModelId.NANO_X,
      transport: rnBleTransportIdentifier,
    })) as DeviceManagementKit["getConnectedDevice"];

    act(() => {
      mockUseFirmwareUpdateHandover.latest?.onReconnectRequired();
    });
    rerender(undefined as never);

    await waitFor(() => expect(result.current.error).toBe("Unable to reconnect to the device"));
    expect(result.current.device).toBeNull();
    expect(result.current.state).toBe("awaitingSessionAfterFirmwareUpdate");
    expect(disconnect).toHaveBeenCalledWith({ sessionId: "session-other" });
  });

  it("drops the run when the user leaves while the old session is still closing", async () => {
    const device = createScriptedTestDevice();
    let releaseDisconnect: (() => void) | undefined;
    const { result, rerender } = renderHook(
      () => useOnboardingWithTool({ dmk: device.dmk, knownDevices: [knownStax], offerSync: false }),
      {
        overrideInitialState: withFlagOverrides({
          deviceOnboarding: { enabled: true, params: { connectUnseededDevice: true } },
        }),
      },
    );
    await connectStax(result, device);

    const disconnect = jest.fn(
      () =>
        new Promise<void>(resolve => {
          releaseDisconnect = resolve;
        }),
    );
    device.dmk.disconnect = disconnect as DeviceManagementKit["disconnect"];
    device.setSession("session-2");

    act(() => {
      mockUseFirmwareUpdateHandover.latest?.onReconnectRequired();
    });
    rerender(undefined as never);
    await waitFor(() => expect(disconnect).toHaveBeenCalled());

    act(() => result.current.abortFirmwareReconnect());
    expect(result.current.status).toBe("idle");
    expect(result.current.state).toBeNull();

    await act(async () => {
      releaseDisconnect?.();
    });
    expect(result.current.device).toBeNull();
    expect(result.current.status).toBe("idle");
  });
});

function lostTransport(log: ReturnType<typeof useOnboardingWithTool>["log"]): boolean {
  return log.some(row => row.event?.type === "TRANSPORT_LOST");
}

async function connectStax(
  result: { current: ReturnType<typeof useOnboardingWithTool> },
  device: ReturnType<typeof createScriptedTestDevice>,
) {
  device.answerState({
    onboardingState: OnboardingStep.WelcomeScreen1,
    numberOfWords: 24,
    currentWordIndex: 0,
  });
  device.show();
  act(() => result.current.connect());
  await waitFor(() => expect(result.current.state).toBe("awaitingStart"));

  device.acceptToggle();
  act(() => result.current.send({ type: "CONTINUE" }));
  await waitFor(() => expect(result.current.state).toBe("checks.genuineCheck.running"));

  act(() => device.passGenuineCheck());
  await waitFor(() => expect(result.current.state).toBe("checks.firmwareCheck"));

  act(() => device.reportAvailableFirmware());
  await waitFor(() => expect(result.current.state).toBe("checks.firmwareUpdateOffered"));

  act(() => result.current.send({ type: "USER_ACCEPT" }));
  await waitFor(() => expect(result.current.state).toBe("checks.firmwareUpdateDelegated"));
}

/** The product session with the devtool's view of it, which owns the log and the next states. */
function useOnboardingWithTool(input: Parameters<typeof useDeviceOnboardingToolSession>[0]) {
  const { session, toolState } = useDeviceOnboardingToolSession(input);
  return { ...session, ...toolState };
}
