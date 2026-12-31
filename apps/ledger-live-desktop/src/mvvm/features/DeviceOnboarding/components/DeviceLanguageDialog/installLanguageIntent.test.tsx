import React from "react";
import { lastValueFrom, toArray } from "rxjs";
import type {
  DeviceConnectionResult,
  DeviceExtractedContext,
} from "@features/platform-device-intent";
import { StatusCodes } from "@ledgerhq/hw-transport/errors";
import {
  LanguageInstallRefusedOnDevice,
  ManagerNotEnoughSpaceError,
} from "@ledgerhq/live-common/errors";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import ManagerAPI from "@ledgerhq/live-common/manager/api";
import network from "@ledgerhq/live-network/network";
import { fireEvent, render, screen } from "tests/testSetup";
import { useDeviceBlocked } from "~/renderer/components/DeviceAction/DeviceBlocker";
import {
  InstallLanguageIntentComponent,
  installLanguageJob,
  type InstallLanguageJobState,
} from "./installLanguageIntent";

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

const connectionResult = {
  dmk: {},
  sessionId: "session-1",
} as unknown as DeviceConnectionResult;

const extractedContext = {} as DeviceExtractedContext;

function BlockerProbe() {
  const blocked = useDeviceBlocked();
  return <div data-testid="device-blocked">{blocked ? "blocked" : "dismissible"}</div>;
}

function renderState(
  jobState: InstallLanguageJobState | undefined,
  { onClose = jest.fn(), onRetry = jest.fn() } = {},
) {
  render(
    <>
      <BlockerProbe />
      <InstallLanguageIntentComponent
        jobState={jobState}
        extraProps={{ language: "french", closeLabel: "Close", onRetry }}
        onClose={onClose}
      />
    </>,
  );
  return { onClose, onRetry };
}

describe("installLanguageJob", () => {
  beforeEach(() => {
    mockTransportSend.mockReset().mockResolvedValue(Buffer.from([0x90, 0x00]));
    mockTransportExchange.mockReset();
    jest
      .mocked(getDeviceInfo)
      .mockReset()
      .mockResolvedValue({ languageId: 0 } as never);
    jest.mocked(network).mockReset();
    jest.spyOn(ManagerAPI, "getLanguagePackagesForDevice").mockResolvedValue([
      {
        language: "french",
        apdu_install_url: "https://example.test/french.apdu",
      } as never,
    ]);
  });

  it("should emit loading, permission, progress, and installed for a non-English language", async () => {
    jest.mocked(network).mockResolvedValue({ data: "e0300000\ne0310000\n" } as never);
    mockTransportExchange.mockResolvedValue(Buffer.from([0x90, 0x00]));
    const onResult = jest.fn();

    const states = await lastValueFrom(
      installLanguageJob({
        deviceConnectionResult: connectionResult,
        deviceExtractedContext: extractedContext,
        input: { language: "french" },
        onResult,
      }).pipe(toArray()),
    );

    expect(states).toEqual([
      { type: "loading" },
      { type: "device-permission-requested" },
      { type: "progress", progress: 0.5 },
      { type: "progress", progress: 1 },
      { type: "installed" },
    ]);
    expect(onResult).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])("should handle a late device reply (closed: %s)", async closed => {
    jest.useFakeTimers();
    try {
      jest.mocked(getDeviceInfo).mockImplementationOnce(async () => {
        await new Promise(resolve => setTimeout(resolve, 1100));
        return { languageId: 0 } as never;
      });
      const onResult = jest.fn();
      const states: InstallLanguageJobState[] = [];
      const subscription = installLanguageJob({
        deviceConnectionResult: connectionResult,
        deviceExtractedContext: extractedContext,
        input: { language: "english" },
        onResult,
      }).subscribe(state => states.push(state));

      await jest.advanceTimersByTimeAsync(1000);
      expect(states).toEqual([{ type: "loading" }, { type: "unresponsiveDevice" }]);
      if (closed) subscription.unsubscribe();
      await jest.advanceTimersByTimeAsync(100);

      expect(states.slice(2)).toEqual(closed ? [] : [{ type: "loading" }, { type: "installed" }]);
      expect(mockTransportSend).toHaveBeenCalledTimes(closed ? 0 : 1);
      expect(onResult).toHaveBeenCalledTimes(closed ? 0 : 1);
    } finally {
      jest.useRealTimers();
    }
  });

  it("should emit an error state without erroring the observable when the user refuses on device", async () => {
    jest.mocked(network).mockResolvedValue({ data: "e0300000\n" } as never);
    mockTransportExchange.mockResolvedValue(Buffer.from([0x55, 0x01]));
    const onResult = jest.fn();

    const states = await lastValueFrom(
      installLanguageJob({
        deviceConnectionResult: connectionResult,
        deviceExtractedContext: extractedContext,
        input: { language: "french" },
        onResult,
      }).pipe(toArray()),
    );

    expect(states[states.length - 1]).toEqual({
      type: "error",
      error: expect.any(LanguageInstallRefusedOnDevice),
    });
    expect(onResult).not.toHaveBeenCalled();
  });

  it("should emit an error state when the device runs out of space", async () => {
    jest.mocked(network).mockResolvedValue({ data: "e0310000\n" } as never);
    mockTransportExchange.mockResolvedValue(
      Buffer.from([StatusCodes.NOT_ENOUGH_SPACE >> 8, StatusCodes.NOT_ENOUGH_SPACE & 0xff]),
    );

    const states = await lastValueFrom(
      installLanguageJob({
        deviceConnectionResult: connectionResult,
        deviceExtractedContext: extractedContext,
        input: { language: "french" },
        onResult: jest.fn(),
      }).pipe(toArray()),
    );

    expect(states[states.length - 1]).toEqual({
      type: "error",
      error: expect.any(ManagerNotEnoughSpaceError),
    });
  });

  it("should emit an error state when downloading the language pack fails", async () => {
    jest.mocked(network).mockRejectedValue(new Error("network down"));

    const states = await lastValueFrom(
      installLanguageJob({
        deviceConnectionResult: connectionResult,
        deviceExtractedContext: extractedContext,
        input: { language: "french" },
        onResult: jest.fn(),
      }).pipe(toArray()),
    );

    expect(states).toEqual([
      { type: "loading" },
      { type: "error", error: expect.objectContaining({ message: "network down" }) },
    ]);
  });
});

describe("InstallLanguageIntentComponent", () => {
  it.each<[string, InstallLanguageJobState | undefined]>([
    ["undefined", undefined],
    ["loading", { type: "loading" }],
    ["device-permission-requested", { type: "device-permission-requested" }],
    ["progress", { type: "progress", progress: 0.42 }],
  ])("should block dismissal during %s", (_, state) => {
    renderState(state);
    expect(screen.getByTestId("device-blocked")).toHaveTextContent("blocked");
  });

  it("should allow dismissal and call onClose when installed", () => {
    const { onClose } = renderState({ type: "installed" });

    expect(screen.getByTestId("device-blocked")).toHaveTextContent("dismissible");
    expect(screen.getByTestId("language-installed")).toBeVisible();
    fireEvent.click(screen.getByTestId("device-onboarding-language-close"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should allow dismissal and expose Retry and Close on error", () => {
    const { onClose, onRetry } = renderState({
      type: "error",
      error: new LanguageInstallRefusedOnDevice(),
    });

    expect(screen.getByTestId("device-blocked")).toHaveTextContent("dismissible");
    expect(screen.getByTestId("device-onboarding-language-error")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
