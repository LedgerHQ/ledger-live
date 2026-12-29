import React from "react";
import { NEVER } from "rxjs";
import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import ManagerAPI from "@ledgerhq/live-common/manager/api";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import network from "@ledgerhq/live-network/network";
import { track } from "@shared/analytics";
import { act, fireEvent, render, screen, waitFor } from "tests/testSetup";
import { DeviceLanguageDialog, deviceLanguageDialogTestIds } from ".";
import type { DeviceLanguageDialogProps } from "./types";

// The device boundary is faked here: the connection and context steps finish at once, and the
// transport is a queue that each test answers. The executor, the install job, the intent
// component and DeviceBlocker are all real.
jest.mock("LLD/components/DeviceIntentExecutor/Connection", () => {
  const { useEffect, useRef } = jest.requireActual<typeof import("react")>("react");
  return {
    __esModule: true,
    default: ({ onConnected }: { onConnected: (result: unknown) => void }) => {
      const done = useRef(false);
      useEffect(() => {
        if (done.current) return;
        done.current = true;
        onConnected(mockConnectionResult);
      }, [onConnected]);
      return null;
    },
  };
});

jest.mock("LLD/components/DeviceIntentExecutor/ContextInitializer", () => {
  const { useEffect, useRef } = jest.requireActual<typeof import("react")>("react");
  return {
    __esModule: true,
    default: ({ onContextInitialized }: { onContextInitialized: (context: unknown) => void }) => {
      const done = useRef(false);
      useEffect(() => {
        if (done.current) return;
        done.current = true;
        onContextInitialized({});
      }, [onContextInitialized]);
      return null;
    },
  };
});

const mockTransportSend = jest.fn();
const mockTransportExchange = jest.fn();

jest.mock("@ledgerhq/live-dmk-shared", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-shared"),
  DmkCompatTransport: jest.fn().mockImplementation(() => ({
    send: mockTransportSend,
    exchange: mockTransportExchange,
  })),
}));

jest.mock("@ledgerhq/live-common/hw/getDeviceInfo", () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock("@ledgerhq/live-network/network", () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const mockConnectionResult = {
  // The executor watches the session. A session that never changes keeps the device connected.
  dmk: { id: "dmk", getDeviceSessionState: () => NEVER },
  sessionId: "session-1",
  compatDeviceId: "device-id",
  compatDeviceName: "Ledger Stax",
  compatDeviceWired: true,
  connectedDevice: {
    id: "device-id",
    name: "Ledger Stax",
    modelId: ledgerToDmkDeviceIdMap[DeviceModelId.stax],
    sessionId: "session-1",
    type: "USB",
    transport: "webhid",
  },
};

const device: Device = { deviceId: "device-id", modelId: DeviceModelId.stax, wired: true };

// The language pack has two APDUs. The first one asks the user to allow the install on the device.
const LANGUAGE_PACK = "e0300000\ne0310000\n";
const OK = [0x90, 0x00];

let pendingDeviceAnswers: Array<(response: Buffer) => void>;

function renderDialog(overrides: Partial<DeviceLanguageDialogProps> = {}) {
  const props: DeviceLanguageDialogProps = {
    device,
    language: "french",
    onInstallStarted: jest.fn(),
    onClose: jest.fn(),
    ...overrides,
  };
  render(<DeviceLanguageDialog {...props} />, {
    initialRoute: "/settings/debug/deviceOnboarding",
  });
  return props;
}

async function answerDevice(status: number[]) {
  const answer = pendingDeviceAnswers.shift();
  if (!answer) throw new Error("The install is not waiting for the device");
  await act(async () => answer(Buffer.from(status)));
}

function pressEscape() {
  fireEvent.keyDown(screen.getByTestId("device-intent-executor-dialog"), { key: "Escape" });
}

function startInstall() {
  fireEvent.click(screen.getByRole("button", { name: "Change language" }));
}

describe("DeviceLanguageDialog", () => {
  beforeEach(() => {
    jest.mocked(track).mockClear();
    pendingDeviceAnswers = [];
    jest.mocked(getDeviceInfo).mockResolvedValue({ languageId: 0 } as never);
    jest.mocked(network).mockResolvedValue({ data: LANGUAGE_PACK } as never);
    mockTransportSend.mockResolvedValue(Buffer.from(OK));
    mockTransportExchange.mockImplementation(
      () => new Promise<Buffer>(resolve => pendingDeviceAnswers.push(resolve)),
    );
    jest
      .spyOn(ManagerAPI, "getLanguagePackagesForDevice")
      .mockResolvedValue([
        { language: "french", apdu_install_url: "https://example.test/french.apdu" } as never,
      ]);
  });

  it("should offer to change the device to the app language", () => {
    renderDialog();

    expect(screen.getByText("Change language on Ledger Stax to Français?")).toBeVisible();
    expect(screen.getByRole("button", { name: "Change language" })).toHaveTextContent(
      "Change language",
    );
    expect(screen.getByRole("button", { name: "Don't change" })).toHaveTextContent("Don't change");
  });

  it("should close when the user taps Don't change", () => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Don't change" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should close on Escape while it only offers the language", () => {
    const { onClose } = renderDialog();

    fireEvent.keyDown(screen.getByTestId(deviceLanguageDialogTestIds.dialog), { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should block dismissal while the device reads its info", async () => {
    let resolveDeviceInfo: (info: unknown) => void = () => {};
    jest
      .mocked(getDeviceInfo)
      .mockImplementation(() => new Promise(resolve => (resolveDeviceInfo = resolve)) as never);
    const { onClose, onInstallStarted } = renderDialog();

    startInstall();

    await waitFor(() => expect(getDeviceInfo).toHaveBeenCalled());
    expect(onInstallStarted).toHaveBeenCalledTimes(1);
    pressEscape();
    expect(onClose).not.toHaveBeenCalled();

    resolveDeviceInfo({ languageId: 0 });
    await waitFor(() => expect(screen.getByTestId("allow-language-installation")).toBeVisible());
  });

  it("should allow Escape after one second without a device info reply", async () => {
    jest.useFakeTimers();
    try {
      jest.mocked(getDeviceInfo).mockImplementation(() => new Promise(() => {}));
      const { onClose } = renderDialog();
      startInstall();
      await act(async () => jest.advanceTimersByTimeAsync(0));
      expect(getDeviceInfo).toHaveBeenCalled();

      await act(async () => jest.advanceTimersByTimeAsync(999));
      pressEscape();
      expect(onClose).not.toHaveBeenCalled();

      await act(async () => jest.advanceTimersByTimeAsync(1));
      pressEscape();
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it("should block dismissal while the device asks for permission and while it installs", async () => {
    const { onClose } = renderDialog();

    startInstall();

    await waitFor(() => expect(screen.getByTestId("allow-language-installation")).toBeVisible());
    pressEscape();
    expect(onClose).not.toHaveBeenCalled();

    await answerDevice(OK);
    await waitFor(() => expect(screen.getByText("50%")).toBeVisible());
    pressEscape();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("should allow closing once the language is installed", async () => {
    const { onClose } = renderDialog();

    startInstall();
    await waitFor(() => expect(screen.getByTestId("allow-language-installation")).toBeVisible());
    await answerDevice(OK);
    await answerDevice(OK);

    await waitFor(() => expect(screen.getByTestId("language-installed")).toBeVisible());
    expect(track).toHaveBeenCalledWith("Page SyncOnboarding LanguageInstalled", {
      selectedLanguage: "french",
    });
    pressEscape();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should allow closing after a refusal on the device, with Retry and Close", async () => {
    const { onClose } = renderDialog();

    startInstall();
    await waitFor(() => expect(screen.getByTestId("allow-language-installation")).toBeVisible());
    await answerDevice([0x55, 0x01]);

    await waitFor(() =>
      expect(screen.getByTestId("device-onboarding-language-error")).toBeVisible(),
    );
    expect(track).toHaveBeenCalledWith("User refused languageInstall on device", {
      deviceType: DeviceModelId.stax,
      connectionType: "USB",
      platform: "LLD",
      flow: "SyncOnboarding",
    });
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
    pressEscape();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
