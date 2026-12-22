import React from "react";
import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  useDeviceOnboardingRun,
  type DeviceOnboardingLeave,
  type DeviceOnboardingStatus,
} from "@features/platform-device-onboarding";
import { createFakeDeviceOnboardingQaToolPort } from "../../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../../testing/i18nWrapper";
import { DeviceOnboardingQaTool } from "./DeviceOnboardingQaTool";
import { useDeviceOnboardingQaToolViewModel } from "./useDeviceOnboardingQaToolViewModel";
import type {
  DeviceOnboardingQaExitHandlerInput,
  DeviceOnboardingQaFunnelProps,
  DeviceOnboardingQaToolPort,
} from "./DeviceOnboardingQaTool.types";

jest.mock("@features/platform-device-onboarding", () => ({
  ...jest.requireActual("@features/platform-device-onboarding"),
  useDeviceOnboardingRun: jest.fn(),
}));

const mockRun = {
  connect: jest.fn(),
  reset: jest.fn(),
  abortFirmwareReconnect: jest.fn(),
  send: jest.fn(),
  actorRef: { current: null as object | null },
  status: "idle" as DeviceOnboardingStatus,
  state: null as string | null,
  error: null as string | null,
  sendableEvents: [] as Array<{ event: { type: string } }>,
  device: null as DeviceOnboardingQaFunnelProps["run"]["device"],
  liveDevice: null as { deviceId: string; modelId: string; wired: boolean } | null,
};

let lastRunInput: { leaveOnboarding: DeviceOnboardingLeave; flags: unknown } | undefined;

beforeEach(() => {
  jest.clearAllMocks();
  mockRun.status = "idle";
  mockRun.state = null;
  mockRun.error = null;
  mockRun.actorRef.current = null;
  mockRun.sendableEvents = [];
  mockRun.device = null;
  mockRun.liveDevice = null;
  lastRunInput = undefined;
  jest.mocked(useDeviceOnboardingRun).mockImplementation(input => {
    lastRunInput = input as typeof lastRunInput;
    return mockRun as unknown as ReturnType<typeof useDeviceOnboardingRun>;
  });
});

function renderFunnel(funnel: DeviceOnboardingQaFunnelProps) {
  return (
    <div>
      <p>Read-only at entry: {funnel.wasReadOnlyAtEntry ? "yes" : "no"}</p>
      <p>Status: {funnel.status}</p>
      <p>Apply exits: {funnel.applyExits ? "on" : "off"}</p>
      {funnel.error ? <p>Error: {funnel.error}</p> : null}
      {funnel.error ? <button onClick={funnel.onRetry}>Retry</button> : null}
      {funnel.canContinue ? <button onClick={funnel.onContinue}>Continue</button> : null}
      <button onClick={funnel.onClose}>Close</button>
    </div>
  );
}

type RenderToolOptions = Readonly<{
  port?: Partial<DeviceOnboardingQaToolPort>;
  onBack?: () => void;
}>;

function renderTool({ port, onBack }: RenderToolOptions = {}) {
  const fakePort = createFakeDeviceOnboardingQaToolPort(port);
  const tool = () => (
    <I18nWrapper>
      <DeviceOnboardingQaTool port={fakePort} renderFunnel={renderFunnel} onBack={onBack} />
    </I18nWrapper>
  );
  const view = render(tool());
  return { rerenderTool: () => view.rerender(tool()) };
}

function renderToolWithPreview(onOpenPreview: () => void) {
  render(
    <I18nWrapper>
      <DeviceOnboardingQaTool
        port={createFakeDeviceOnboardingQaToolPort()}
        renderFunnel={renderFunnel}
        onOpenPreview={onOpenPreview}
      />
    </I18nWrapper>,
  );
}

function renderViewModel({ port, onBack }: RenderToolOptions = {}) {
  const fakePort = createFakeDeviceOnboardingQaToolPort(port);
  return renderHook(
    () => useDeviceOnboardingQaToolViewModel({ port: fakePort, renderFunnel, onBack }),
    { wrapper: I18nWrapper },
  );
}

const clickConnect = () => userEvent.click(screen.getByRole("button", { name: "Connect" }));

describe("DeviceOnboardingQaTool", () => {
  it("starts every machine input off when the port starts them off", () => {
    const { result } = renderViewModel();

    expect(result.current.machineInputs.map(input => input.selected)).toEqual([
      false,
      false,
      false,
    ]);
    expect(result.current.applyExits.selected).toBe(false);
  });

  it("hands the run to the port's run host", () => {
    const useRunHost = jest.fn();

    const { result } = renderViewModel({ port: { useRunHost } });

    expect(result.current.funnel).toBeNull();
    expect(useRunHost).toHaveBeenCalledWith(
      expect.objectContaining({ status: "idle", send: expect.any(Function) }),
      expect.anything(),
    );
  });

  it("should forward session loss even when the last known device stays the same", () => {
    mockRun.liveDevice = { deviceId: "nano", modelId: "nanoX", wired: true };
    mockRun.device = { name: "Nano", modelId: "nanoX", sessionId: "session", wired: true };
    const { result, rerender } = renderViewModel();
    act(() => result.current.onStart());
    expect(result.current.funnel?.run.device).toBe(mockRun.device);

    mockRun.device = null;
    rerender();

    expect(result.current.funnel?.run.device).toBeNull();
    expect(result.current.funnel?.run.liveDevice).toBe(mockRun.liveDevice);
  });

  it("starts the machine inputs from the port", () => {
    const { result } = renderViewModel({
      port: {
        initialMachineInputs: {
          offerSync: true,
          connectSeededDevice: true,
          connectUnseededDevice: false,
        },
      },
    });

    expect(result.current.machineInputs.map(input => input.selected)).toEqual([true, true, false]);
  });

  it("names each switch after its label and a stable name", () => {
    const { result } = renderViewModel();

    expect(result.current.machineInputs.map(({ label, name }) => ({ label, name }))).toEqual([
      { label: "Offer Ledger Sync", name: "device-onboarding-qa-offerSync" },
      { label: "Connect a seeded device", name: "device-onboarding-qa-connectSeededDevice" },
      { label: "Connect an unseeded device", name: "device-onboarding-qa-connectUnseededDevice" },
    ]);
    expect(result.current.applyExits).toEqual(
      expect.objectContaining({ label: "Apply exits", name: "device-onboarding-qa-apply-exits" }),
    );
  });

  it("feeds the machine input that a switch changes to the run", () => {
    const { result } = renderViewModel();

    act(() => result.current.machineInputs[1].onChange(true));

    expect(lastRunInput?.flags).toEqual({
      offerSync: false,
      connectSeededDevice: true,
      connectUnseededDevice: false,
    });
  });

  it("keeps the apply exits switch separate from the machine inputs", () => {
    const { result } = renderViewModel();

    act(() => result.current.applyExits.onChange(true));

    expect(result.current.applyExits.selected).toBe(true);
    expect(lastRunInput?.flags).not.toHaveProperty("applyExits");
  });

  it("connects straight away when the funnel starts from idle", async () => {
    renderTool();

    await clickConnect();

    expect(mockRun.connect).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Read-only at entry: yes")).toBeVisible();
  });

  it("starts the funnel as not read-only when the user already onboarded a device", async () => {
    renderTool({ port: { isReadOnly: false } });

    await clickConnect();

    expect(screen.getByText("Read-only at entry: no")).toBeVisible();
  });

  it("resets an exited run and connects once it is idle again", async () => {
    mockRun.status = "exited";
    const { rerenderTool } = renderTool();

    await clickConnect();

    expect(mockRun.reset).toHaveBeenCalledTimes(1);
    expect(mockRun.connect).not.toHaveBeenCalled();

    mockRun.status = "idle";
    rerenderTool();

    expect(mockRun.connect).toHaveBeenCalledTimes(1);
  });

  it("resets a run left after an unseeded device completed before connecting again", async () => {
    mockRun.status = "running";
    mockRun.actorRef.current = null;
    const { rerenderTool } = renderTool();

    await clickConnect();

    expect(mockRun.reset).toHaveBeenCalledTimes(1);
    expect(mockRun.connect).not.toHaveBeenCalled();

    mockRun.status = "idle";
    rerenderTool();

    expect(mockRun.connect).toHaveBeenCalledTimes(1);
  });

  it("hands the run's exits to the port's exit handler with the apply exits switch", () => {
    const leave = jest.fn();
    const useExitHandler = jest.fn(() => leave);
    const { result } = renderViewModel({ port: { useExitHandler } });

    act(() => result.current.applyExits.onChange(true));
    act(() => result.current.onStart());

    expect(useExitHandler).toHaveBeenLastCalledWith(
      expect.objectContaining({ applyExits: true, wasReadOnlyAtEntry: true }),
    );
    expect(lastRunInput?.leaveOnboarding).toBe(leave);
  });

  it("reports an exit in the panel, applied or not", () => {
    const reporters: DeviceOnboardingLeave[] = [];
    const useExitHandler: DeviceOnboardingQaToolPort["useExitHandler"] = ({ onExit }) => {
      reporters.push(onExit);
      return jest.fn();
    };
    const { result } = renderViewModel({ port: { useExitHandler } });
    act(() => result.current.onStart());

    const context = { deviceModelId: "stax", sessionId: "session-1" };
    act(() => reporters[0]("completed", context as Parameters<DeviceOnboardingLeave>[1]));

    expect(result.current.exit.exit).toEqual({
      reason: "completed",
      deviceModelId: "stax",
      sessionId: "session-1",
    });
    expect(result.current.funnel).toBeNull();
  });

  it("keeps the read-only entry after the funnel exits, for the completion to redirect", () => {
    const useExitHandler = jest.fn((_input: DeviceOnboardingQaExitHandlerInput) => jest.fn());
    const { result } = renderViewModel({ port: { useExitHandler } });
    act(() => result.current.onStart());
    const { onExit } = useExitHandler.mock.calls[0][0];

    act(() => onExit("completed", { deviceModelId: "stax", sessionId: "session-1" } as never));

    expect(useExitHandler).toHaveBeenLastCalledWith(
      expect.objectContaining({ wasReadOnlyAtEntry: true }),
    );
    expect(result.current.funnel).toBeNull();
  });

  it("hands the Ledger of the run to the exit handler, not the selected one", () => {
    const useExitHandler = jest.fn((_input: DeviceOnboardingQaExitHandlerInput) => jest.fn());
    const stax = { deviceId: "stax-1", modelId: "stax", wired: true };
    const { result, rerender } = renderViewModel({ port: { useExitHandler } });
    act(() => result.current.onStart());

    mockRun.liveDevice = stax;
    rerender();

    expect(useExitHandler).toHaveBeenLastCalledWith(expect.objectContaining({ runDevice: stax }));
  });

  it("passes the apply exits switch to the funnel", () => {
    const { result } = renderViewModel();

    act(() => result.current.applyExits.onChange(true));
    act(() => result.current.onStart());

    expect(result.current.funnel?.applyExits).toBe(true);
  });

  it("shows the connection error in the funnel and retries the connection from it", async () => {
    mockRun.error = "Unable to connect to the device";
    renderTool();

    await clickConnect();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(screen.getByText("Error: Unable to connect to the device")).toBeVisible();
    expect(mockRun.connect).toHaveBeenCalledTimes(2);
  });

  it("sends QUIT to a running funnel when it is closed", async () => {
    const { rerenderTool } = renderTool();
    await clickConnect();

    mockRun.status = "running";
    mockRun.actorRef.current = {};
    rerenderTool();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(mockRun.send).toHaveBeenCalledWith({ type: "QUIT" });
    expect(mockRun.reset).not.toHaveBeenCalled();
  });

  it("resets the run and returns to the panel when it is closed before a device is connected", async () => {
    const { rerenderTool } = renderTool();
    await clickConnect();

    mockRun.status = "connecting";
    mockRun.actorRef.current = null;
    rerenderTool();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(mockRun.reset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Connect" })).toBeVisible();
  });

  it("shows the run status in the funnel", async () => {
    mockRun.status = "running";
    renderTool();

    await clickConnect();

    expect(screen.getByText("Status: running")).toBeVisible();
  });

  it("offers Continue only while the machine accepts it, and sends it on request", async () => {
    mockRun.status = "running";
    mockRun.sendableEvents = [{ event: { type: "CONTINUE" } }];
    renderTool();
    await clickConnect();

    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(mockRun.send).toHaveBeenCalledWith({ type: "CONTINUE" });
  });

  it("hides Continue when the machine does not accept it", async () => {
    mockRun.status = "running";
    mockRun.sendableEvents = [{ event: { type: "QUIT" } }];
    renderTool();

    await clickConnect();

    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
  });

  it("shows no exit before the funnel ends", () => {
    renderTool();

    expect(screen.getByTestId("device-onboarding-qa-exit")).toHaveTextContent("No exit yet");
  });

  it("shows the exit reason, model and session id, and leaves the funnel, when the run leaves", async () => {
    renderTool({ port: { useExitHandler: ({ onExit }) => onExit } });
    await clickConnect();

    act(() => {
      lastRunInput?.leaveOnboarding("userQuit", {
        deviceModelId: "nanoX",
        sessionId: "session-9",
      } as Parameters<DeviceOnboardingLeave>[1]);
    });

    const exit = screen.getByTestId("device-onboarding-qa-exit");
    expect(exit).toHaveTextContent("Reason: userQuit");
    expect(exit).toHaveTextContent("Model: nanoX");
    expect(exit).toHaveTextContent("Session: session-9");
    expect(screen.getByRole("button", { name: "Connect" })).toBeVisible();
  });

  it("aborts firmware reconnect and closes the funnel when closing while awaiting the updated device", async () => {
    mockRun.actorRef.current = {};
    mockRun.state = "awaitingSessionAfterFirmwareUpdate";
    renderTool();

    await clickConnect();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(mockRun.abortFirmwareReconnect).toHaveBeenCalledTimes(1);
    expect(mockRun.send).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Connect" })).toBeVisible();
  });

  it("goes back with the back arrow", async () => {
    const onBack = jest.fn();
    renderTool({ onBack });

    await userEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  describe("preview", () => {
    it("has no preview button when the app gives no preview", () => {
      renderTool();

      expect(
        screen.queryByRole("button", { name: "Preview Setup screen" }),
      ).not.toBeInTheDocument();
    });

    it("asks the app to open its preview, without connecting a device", async () => {
      const onOpenPreview = jest.fn();
      renderToolWithPreview(onOpenPreview);

      await userEvent.click(screen.getByRole("button", { name: "Preview Setup screen" }));

      expect(onOpenPreview).toHaveBeenCalledTimes(1);
      expect(mockRun.connect).not.toHaveBeenCalled();
    });

    it("keeps the tool on screen while the app shows its preview", async () => {
      renderToolWithPreview(jest.fn());

      await userEvent.click(screen.getByRole("button", { name: "Preview Setup screen" }));

      expect(screen.getByRole("button", { name: "Connect" })).toBeVisible();
    });
  });

  it("has no back arrow when the app gives no way back", () => {
    renderTool();

    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
  });
});
