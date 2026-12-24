import React from "react";
import { NEVER } from "rxjs";
import {
  AlreadySendingApduError,
  ApduResponse,
  CloseAppCommand,
  CommandResultFactory,
  DeviceModelId as DmkDeviceModelId,
  GetAppAndVersionCommand,
} from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { DeviceModelInfo } from "@ledgerhq/types-live";
import { DeviceManagementKitTransport } from "@ledgerhq/live-dmk-desktop";
import { render, screen, waitFor, withFlagOverrides, within } from "tests/testSetup";
import { DeviceOnboardingQa } from "..";
import { PREVIEW_COPY } from "../screens/DeviceOnboardingQa/SetupPreview/copy";
import { PREVIEW_MACHINE_STATES } from "../screens/DeviceOnboardingQa/SetupPreview/machineStates";
import { PREVIEW_MODELS } from "../screens/DeviceOnboardingQa/SetupPreview/previewPorts";
import { t } from "~/renderer/i18n/init";

const mockTransportOpen = jest.fn<Promise<unknown>, []>(() => new Promise(() => undefined));
const mockDmk = {
  listConnectedDevices: jest.fn(() => []),
  getConnectedDevice: jest.fn(({ sessionId }: { sessionId: string }) => ({
    id: "nano-x-1",
    name: "Ledger Nano X",
    modelId: DmkDeviceModelId.NANO_X,
    sessionId,
    transport: "web-hid",
  })),
  getDeviceSessionState: jest.fn(() => NEVER),
  disconnect: jest.fn(async () => undefined),
  sendCommand: jest.fn(({ command }: { command: unknown }) => {
    if (command instanceof GetAppAndVersionCommand) {
      return Promise.resolve(CommandResultFactory({ data: { name: "BOLOS", version: "1.0.0" } }));
    }
    return Promise.resolve(
      CommandResultFactory({
        data: {
          isBootloader: false,
          isOsu: false,
          seVersion: "2.2.3",
          recoveryKeyStatus: null,
          secureElementFlags: {
            isOnboarded: true,
            isInRecoveryMode: false,
            isSecureConnectionAllowed: false,
          },
        },
      }),
    );
  }),
  executeDeviceAction: jest.fn(() => ({ observable: NEVER, cancel: jest.fn() })),
};

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  ConnectDeviceUIStateTypes: {},
  DeviceManagementKitTransport: class {
    static open() {
      return mockTransportOpen();
    }
    constructor(
      readonly dmk: typeof mockDmk,
      readonly sessionId: string,
    ) {}
  },
  connectDevice: () => ({ subscribe: () => ({ unsubscribe: () => undefined }) }),
  getDeviceManagementKit: () => mockDmk,
  webHidTransportIdentifier: "web-hid",
}));

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

function connectMockSeededDevice(sessionId: string) {
  const Transport = DeviceManagementKitTransport as unknown as new (
    dmk: typeof mockDmk,
    sessionId: string,
  ) => unknown;
  mockTransportOpen.mockResolvedValueOnce(new Transport(mockDmk, sessionId));
}

function previewStateLabel(value: string) {
  const state = PREVIEW_MACHINE_STATES.find(option => option.value === value);
  if (!state) throw new Error(`No preview state "${value}"`);
  return state.label;
}

const copy = {
  applyExits: t("settings.debug.deviceOnboardingQa.applyExits.label"),
  preview: t("settings.debug.deviceOnboardingQa.preview"),
  connect: t("settings.debug.deviceOnboardingQa.connect"),
  setupTitle: t("deviceOnboarding.setup.title"),
  pinStage: previewStateLabel("deviceSetup.pin"),
  pinDescription: t("deviceOnboarding.setup.pin.description"),
};
const nanoXProductName = PREVIEW_MODELS.find(
  ({ actionModelId }) => actionModelId === "nanoX",
)?.productName;

function renderQa(options: Parameters<typeof render>[1] = {}) {
  return render(<DeviceOnboardingQa />, options);
}

describe("DeviceOnboardingQa", () => {
  beforeEach(() => {
    mockTransportOpen.mockReset();
    mockTransportOpen.mockImplementation(() => new Promise(() => undefined));
  });

  it("should show the machine input switches off when the flag params are off", () => {
    renderQa();

    const switches = screen.getAllByRole("switch");

    expect(switches).toHaveLength(4);
    switches.forEach(toggle => expect(toggle).not.toBeChecked());
  });

  it("should start the machine input switches from the deviceOnboarding flag params", () => {
    renderQa({
      initialState: withFlagOverrides({
        deviceOnboarding: {
          params: { offerLedgerSync: true, connectSeededDevice: true },
        },
      }),
    });

    const switches = screen.getAllByRole("switch");

    expect(switches[0]).toBeChecked();
    expect(switches[1]).toBeChecked();
    expect(switches[2]).not.toBeChecked();
  });

  it("should keep the QA settings when the preview is opened and closed", async () => {
    const { user } = renderQa();
    const applyExits = screen.getByRole("switch", { name: copy.applyExits });
    const openPreview = screen.getByRole("button", { name: copy.preview });

    await user.click(applyExits);
    await user.click(openPreview);

    const preview = screen.getByRole("dialog", { name: PREVIEW_COPY.title });
    expect(within(preview).getByText(copy.setupTitle)).toBeVisible();
    expect(screen.queryByRole("button", { name: copy.connect })).toBeNull();

    await user.keyboard("{Escape}");

    await waitFor(() => expect(preview).not.toBeInTheDocument());
    expect(screen.getByRole("switch", { name: copy.applyExits })).toBe(applyExits);
    expect(applyExits).toBeChecked();
    await waitFor(() => expect(openPreview).toHaveFocus());
  });

  it("should update Setup when the preview controls change the model and stage", async () => {
    const { user } = renderQa();
    await user.click(screen.getByRole("button", { name: copy.preview }));
    const preview = within(screen.getByRole("dialog", { name: PREVIEW_COPY.title }));

    await user.click(preview.getByRole("button", { name: nanoXProductName }));
    await user.click(preview.getByRole("button", { name: copy.pinStage }));

    expect(preview.getByText("3/4")).toBeVisible();
    expect(preview.getByText(copy.pinDescription)).toBeVisible();
  });

  it("should mount the funnel host when Connect is clicked", async () => {
    const { user } = renderQa();

    await user.click(screen.getByRole("button", { name: copy.connect }));

    expect(await screen.findByTestId("device-onboarding-flow-host")).toBeVisible();
    expect(screen.getByTestId("device-onboarding-qa-status")).toHaveTextContent(
      "Status: connecting",
    );
    expect(screen.getByTestId("device-onboarding-qa-read-only")).toHaveTextContent(
      "Read-only: yes",
    );
    expect(screen.queryByText(t("deviceOnboarding.connection.connecting"))).toBeNull();
  });

  it("should mount the funnel host when a device was already onboarded", async () => {
    const { user } = renderQa({
      initialState: {
        settings: {
          lastSeenDevice: { modelId: DeviceModelId.stax } as DeviceModelInfo,
        },
      },
    });

    await user.click(screen.getByRole("button", { name: copy.connect }));

    expect(await screen.findByTestId("device-onboarding-flow-host")).toBeVisible();
  });

  it("should keep the Stax flow open on 0x6901 until the device answers", async () => {
    connectMockSeededDevice("stax-session");
    mockDmk.getConnectedDevice.mockReturnValueOnce({
      id: "stax-1",
      name: "Ledger Stax",
      modelId: DmkDeviceModelId.STAX,
      sessionId: "stax-session",
      transport: "web-hid",
    });
    const pending = new GetAppAndVersionCommand().parseResponse(
      new ApduResponse({ data: new Uint8Array(), statusCode: Uint8Array.of(0x69, 0x01) }),
    );
    mockDmk.sendCommand
      .mockClear()
      .mockResolvedValueOnce(pending)
      .mockResolvedValueOnce(CommandResultFactory({ data: { name: "Bitcoin", version: "1.0.0" } }));
    const { user } = renderQa({
      initialState: withFlagOverrides({
        deviceOnboarding: { params: { connectSeededDevice: true } },
      }),
    });

    await user.click(screen.getByRole("button", { name: copy.connect }));

    expect(await screen.findByLabelText("Continue on your Ledger Stax")).toBeVisible();
    expect(screen.queryByText(t("deviceOnboarding.connection.connecting"))).toBeNull();
    expect(mockDmk.sendCommand).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("device-onboarding-unlock-sheet")).toBeNull();
    expect(
      await screen.findByTestId("device-onboarding-checks", {}, { timeout: 3000 }),
    ).toBeVisible();
    expect(screen.queryByLabelText("Continue on your Ledger Stax")).toBeNull();
    expect(mockDmk.sendCommand).toHaveBeenCalledWith(
      expect.objectContaining({ command: expect.any(CloseAppCommand) }),
    );
  });

  it("should exit onboarding immediately when the user closes the busy device dialog", async () => {
    connectMockSeededDevice("busy-session");
    mockDmk.sendCommand.mockRejectedValueOnce(new AlreadySendingApduError());
    const { user } = renderQa();
    await user.click(screen.getByRole("button", { name: copy.connect }));
    const dialog = await screen.findByLabelText("Continue on your Ledger Nano X");

    await user.click(within(dialog).getByRole("button", { name: /close/i }));

    expect(screen.queryByTestId("device-onboarding-flow-host")).toBeNull();
    expect(screen.getByRole("button", { name: copy.connect })).toBeVisible();
    expect(screen.getByTestId("device-onboarding-qa-exit")).toHaveTextContent("Reason: userQuit");
  });

  it("should return to the QA panel when the funnel is closed before a device connects", async () => {
    const { user } = renderQa();
    await user.click(screen.getByRole("button", { name: copy.connect }));
    await screen.findByTestId("device-onboarding-flow-host");

    await user.click(screen.getByRole("button", { name: t("common.close") }));

    await waitFor(() => expect(screen.getByRole("button", { name: copy.connect })).toBeVisible());
    expect(screen.getByTestId("device-onboarding-qa-exit")).toHaveTextContent("No exit yet");
  });

  it("should leave the funnel and show the exit in the QA panel when quitting a seeded device", async () => {
    connectMockSeededDevice("session-9");
    const { user } = renderQa({
      initialState: withFlagOverrides({
        deviceOnboarding: { params: { connectSeededDevice: true } },
      }),
    });
    await user.click(screen.getByRole("button", { name: copy.connect }));
    await screen.findByTestId("device-onboarding-checks");

    await user.click(screen.getByRole("button", { name: t("common.close") }));
    await user.click(
      await screen.findByRole("button", { name: t("deviceOnboarding.quitConfirmation.leave") }),
    );

    await waitFor(() => expect(screen.getByRole("button", { name: copy.connect })).toBeVisible());
    expect(screen.queryByTestId("device-onboarding-flow-host")).toBeNull();
    const exit = screen.getByTestId("device-onboarding-qa-exit");
    expect(exit).toHaveTextContent("Reason: userQuit");
    expect(exit).toHaveTextContent("Model: nanoX");
    expect(exit).toHaveTextContent("Session: session-9");
  });

  it("should still report the exit in the QA panel when Apply exits is on", async () => {
    connectMockSeededDevice("session-10");
    const { user } = renderQa({
      initialState: withFlagOverrides({
        deviceOnboarding: { params: { connectSeededDevice: true } },
      }),
    });
    await user.click(screen.getByRole("switch", { name: copy.applyExits }));
    await user.click(screen.getByRole("button", { name: copy.connect }));
    await screen.findByTestId("device-onboarding-checks");

    await user.click(screen.getByRole("button", { name: t("common.close") }));
    await user.click(
      await screen.findByRole("button", { name: t("deviceOnboarding.quitConfirmation.leave") }),
    );

    await waitFor(() => expect(screen.getByRole("button", { name: copy.connect })).toBeVisible());
    expect(screen.getByTestId("device-onboarding-qa-exit")).toHaveTextContent("Reason: userQuit");
    expect(screen.getByTestId("device-onboarding-qa-exit")).toHaveTextContent(
      "Session: session-10",
    );
  });
});
