// oxlint-disable typescript/consistent-type-assertions
import {
  type ConnectedDevice,
  type DeviceSessionState,
  DeviceModelId,
  DeviceStatus,
  CommandResultFactory,
} from "@ledgerhq/device-management-kit";
import { BehaviorSubject, NEVER, Subject } from "rxjs";
import type { ActiveDeviceState } from "./activeDeviceState";
import { createActiveDeviceStore, type ActiveDeviceStoreDmk } from "./createActiveDeviceStore";

const atom = { sessionId: "atom", modelId: DeviceModelId.NANO_S } as ConnectedDevice;
const nanoX = { sessionId: "nano-x", modelId: DeviceModelId.NANO_X } as ConnectedDevice;

const sessionState = (deviceStatus: DeviceStatus) => ({ deviceStatus }) as DeviceSessionState;

type SetupOptions = Readonly<{
  sessionStates?: Record<string, BehaviorSubject<DeviceSessionState>>;
  batteryPercent?: number;
  batteryPollingInterval?: number;
  canSendCommand?: (sessionId: string) => boolean;
}>;

const setup = ({
  sessionStates = {},
  batteryPercent = 80,
  batteryPollingInterval,
  canSendCommand,
}: SetupOptions = {}) => {
  const connectedDevices = new Subject<ConnectedDevice[]>();
  const releaseRefresher = jest.fn();
  const dmk = {
    listenToConnectedDevices: () => connectedDevices,
    getDeviceSessionState: ({ sessionId }: { sessionId: string }) =>
      sessionStates[sessionId] ?? NEVER,
    sendCommand: jest.fn(() => Promise.resolve(CommandResultFactory({ data: batteryPercent }))),
    disableDeviceSessionRefresher: jest.fn(() => releaseRefresher),
  };
  const store = createActiveDeviceStore(dmk as unknown as ActiveDeviceStoreDmk, {
    now: () => 42,
    batteryPollingInterval,
    canSendCommand,
  });
  const states: ActiveDeviceState[] = [];
  store.state$.subscribe(state => states.push(state));
  return { connectedDevices, dmk, releaseRefresher, store, states };
};

describe("createActiveDeviceStore", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("follows the DMK sessions", () => {
    const { connectedDevices, store } = setup();

    connectedDevices.next([atom, nanoX]);

    expect(store.getState().activeSessionId).toBe("nano-x");
  });

  it("keeps when the active session closed", () => {
    const { connectedDevices, store } = setup();
    connectedDevices.next([atom, nanoX]);

    connectedDevices.next([atom]);

    expect(store.getState().disconnectedAt).toBe(42);
  });

  it("switches the active device once", () => {
    const { connectedDevices, store, states } = setup();
    connectedDevices.next([atom, nanoX]);
    const statesBefore = states.length;

    store.setActive("atom");
    store.setActive("atom");

    expect(store.getState().activeSessionId).toBe("atom");
    expect(states).toHaveLength(statesBefore + 1);
  });

  it("stops following the DMK sessions once stopped", () => {
    const { connectedDevices, store } = setup();

    store.stop();
    connectedDevices.next([atom]);

    expect(store.getState().activeSessionId).toBeNull();
  });

  it("follows the lock state of each session", () => {
    const nanoXState = new BehaviorSubject(sessionState(DeviceStatus.CONNECTED));
    const { connectedDevices, store } = setup({ sessionStates: { "nano-x": nanoXState } });
    connectedDevices.next([nanoX]);

    nanoXState.next(sessionState(DeviceStatus.LOCKED));

    expect(store.getState().sessionStatuses["nano-x"]).toEqual({ isLocked: true });

    nanoXState.next(sessionState(DeviceStatus.CONNECTED));

    expect(store.getState().sessionStatuses["nano-x"]).toEqual({ isLocked: false });
  });

  it("forgets the status of a closed session", () => {
    const nanoXState = new BehaviorSubject(sessionState(DeviceStatus.LOCKED));
    const { connectedDevices, store } = setup({ sessionStates: { "nano-x": nanoXState } });
    connectedDevices.next([nanoX]);

    connectedDevices.next([]);
    nanoXState.next(sessionState(DeviceStatus.CONNECTED));

    expect(store.getState().sessionStatuses).toEqual({});
  });

  it("reads the battery of an idle device that reports it", async () => {
    jest.useFakeTimers();
    const nanoXState = new BehaviorSubject(sessionState(DeviceStatus.CONNECTED));
    const { connectedDevices, dmk, store } = setup({
      sessionStates: { "nano-x": nanoXState },
      batteryPercent: 12,
      batteryPollingInterval: 60_000,
    });

    connectedDevices.next([nanoX]);
    await jest.advanceTimersByTimeAsync(0);

    expect(dmk.sendCommand).toHaveBeenCalledWith(expect.objectContaining({ sessionId: "nano-x" }));
    expect(store.getState().sessionStatuses["nano-x"]).toEqual({
      isLocked: false,
      batteryPercent: 12,
    });
  });

  it("never reads the battery while a legacy job holds the session or the device is locked", async () => {
    jest.useFakeTimers();
    const nanoXState = new BehaviorSubject(sessionState(DeviceStatus.CONNECTED));
    let isLegacyJobRunning = true;
    const { connectedDevices, dmk } = setup({
      sessionStates: { "nano-x": nanoXState },
      batteryPollingInterval: 60_000,
      canSendCommand: () => !isLegacyJobRunning,
    });

    connectedDevices.next([nanoX]);
    await jest.advanceTimersByTimeAsync(0);
    isLegacyJobRunning = false;
    nanoXState.next(sessionState(DeviceStatus.LOCKED));
    await jest.advanceTimersByTimeAsync(60_000);

    expect(dmk.sendCommand).not.toHaveBeenCalled();
  });

  it("never reads the battery of a model that does not report it", async () => {
    jest.useFakeTimers();
    const atomState = new BehaviorSubject(sessionState(DeviceStatus.CONNECTED));
    const { connectedDevices, dmk } = setup({
      sessionStates: { atom: atomState },
      batteryPollingInterval: 60_000,
    });

    connectedDevices.next([atom]);
    await jest.advanceTimersByTimeAsync(60_000);

    expect(dmk.sendCommand).not.toHaveBeenCalled();
  });

  it("pauses the refresher and the battery reads while paused", async () => {
    jest.useFakeTimers();
    const nanoXState = new BehaviorSubject(sessionState(DeviceStatus.CONNECTED));
    const { connectedDevices, dmk, releaseRefresher, store } = setup({
      sessionStates: { "nano-x": nanoXState },
      batteryPollingInterval: 60_000,
    });
    store.setPaused(true);

    connectedDevices.next([nanoX]);
    await jest.advanceTimersByTimeAsync(60_000);

    expect(dmk.disableDeviceSessionRefresher).toHaveBeenCalledWith({
      sessionId: "nano-x",
      blockerId: "app-paused",
    });
    expect(dmk.sendCommand).not.toHaveBeenCalled();

    store.setPaused(false);
    await jest.advanceTimersByTimeAsync(0);

    expect(releaseRefresher).toHaveBeenCalledTimes(1);
    expect(dmk.sendCommand).toHaveBeenCalledTimes(1);
  });
});
