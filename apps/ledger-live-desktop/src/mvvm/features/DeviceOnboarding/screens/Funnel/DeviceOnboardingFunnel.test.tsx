import React from "react";
import { act, fireEvent, render, screen, within } from "tests/testSetup";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import { reconnectTimeoutMs } from "@features/flow-device-onboarding";
import { DeviceOnboardingFunnel } from "./DeviceOnboardingFunnel";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

const nanoX = {
  deviceId: "nano-x-id",
  deviceName: "Nano X 1A2B",
  modelId: "nanoX",
  wired: true,
};

type FakeRun = DeviceOnboardingQaFunnelProps["run"];

function fakeRun(overrides: Partial<FakeRun> = {}): FakeRun {
  return {
    state: "readingState",
    context: null,
    snapshot: undefined,
    liveDevice: nanoX,
    status: "running",
    error: null,
    send: jest.fn(),
    connect: jest.fn(),
    ...overrides,
  } as FakeRun;
}

function funnelProps(run: FakeRun, overrides: Partial<DeviceOnboardingQaFunnelProps> = {}) {
  return {
    wasReadOnlyAtEntry: true,
    applyExits: false,
    status: run.status,
    error: run.error,
    canContinue: false,
    run,
    onContinue: jest.fn(),
    onRetry: jest.fn(),
    onClose: jest.fn(),
    ...overrides,
  } satisfies DeviceOnboardingQaFunnelProps;
}

function renderFunnel(run: FakeRun, overrides: Partial<DeviceOnboardingQaFunnelProps> = {}) {
  const props = funnelProps(run, overrides);
  const view = render(<DeviceOnboardingFunnel {...props} />);
  const rerenderWith = (next: FakeRun) =>
    view.rerender(
      <DeviceOnboardingFunnel {...props} run={next} status={next.status} error={next.error} />,
    );
  return { props, rerenderWith };
}

describe("DeviceOnboardingFunnel", () => {
  beforeEach(() => {
    jest.mocked(openURL).mockClear();
  });

  describe("locked device", () => {
    it("should ask to unlock the device over the current screen", () => {
      renderFunnel(fakeRun({ state: "deviceLocked" }));

      expect(screen.getByTestId("device-onboarding-unlock-sheet")).toBeVisible();
      expect(screen.getByLabelText("Unlock your Ledger Nano X")).toBeVisible();
    });

    it("should not offer to close the unlock sheet", () => {
      renderFunnel(fakeRun({ state: "deviceLocked" }));

      expect(screen.queryByRole("button", { name: /close/i })).toBeNull();
    });

    it("should hide the unlock sheet once the device is unlocked", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: "deviceLocked" }));

      rerenderWith(fakeRun({ state: "readingState" }));

      expect(screen.queryByTestId("device-onboarding-unlock-sheet")).toBeNull();
    });
  });

  describe("device dropped during the checks", () => {
    it("should ask to power the device on while the session reconnects", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: "checks.checksIdle" }));

      rerenderWith(fakeRun({ state: "awaitingSession", error: null }));

      expect(screen.getByTestId("device-onboarding-power-on-sheet")).toBeVisible();
      expect(screen.getByLabelText("Power on and unlock your Ledger Nano X")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-reconnect-failed-sheet")).toBeNull();
    });

    it("should quit from the power-on sheet header, and not on Escape", () => {
      const { rerenderWith, props } = renderFunnel(fakeRun({ state: "checks.checksIdle" }));
      rerenderWith(fakeRun({ state: "awaitingSession" }));

      fireEvent.keyDown(screen.getByTestId("device-onboarding-power-on-sheet"), { key: "Escape" });
      expect(props.onClose).not.toHaveBeenCalled();

      const powerOnSheet = screen.getByTestId("device-onboarding-power-on-sheet");
      fireEvent.click(within(powerOnSheet).getByRole("button", { name: /close/i }));
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it("should reconnect the device that dropped by its id", () => {
      const run = fakeRun({ state: "checks.checksIdle" });
      const { rerenderWith } = renderFunnel(run);

      rerenderWith(fakeRun({ state: "awaitingSession", connect: run.connect }));

      expect(run.connect).toHaveBeenCalledWith("nano-x-id");
    });

    it("should show the failed sheet with Try again and Get help when the connection errors", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: "checks.checksIdle" }));

      rerenderWith(fakeRun({ state: "awaitingSession", error: "unknown-error" }));

      expect(screen.getByTestId("device-onboarding-reconnect-failed-sheet")).toBeVisible();
      expect(screen.getByText("Couldn't connect to Ledger Nano X")).toBeVisible();
      expect(screen.queryByTestId("device-onboarding-power-on-sheet")).toBeNull();
    });

    it("should try the same device again from the failed sheet", () => {
      const run = fakeRun({ state: "checks.checksIdle" });
      const { rerenderWith } = renderFunnel(run);
      rerenderWith(
        fakeRun({ state: "awaitingSession", error: "unknown-error", connect: run.connect }),
      );
      (run.connect as jest.Mock).mockClear();

      fireEvent.click(screen.getByRole("button", { name: "Try again" }));

      expect(run.connect).toHaveBeenCalledWith("nano-x-id");
    });

    it("should open the help article from the failed sheet with Get help, and keep the funnel", () => {
      const { rerenderWith } = renderFunnel(fakeRun({ state: "checks.checksIdle" }));
      rerenderWith(fakeRun({ state: "awaitingSession", error: "unknown-error" }));

      fireEvent.click(screen.getByRole("button", { name: "Get help" }));

      expect(openURL).toHaveBeenCalledWith(urls.troubleshootingUSB);
      expect(screen.getByTestId("device-onboarding-reconnect-failed-sheet")).toBeVisible();
    });

    it("should show the failed sheet once the device stays off for the whole reconnection window", () => {
      jest.useFakeTimers();
      try {
        const { rerenderWith } = renderFunnel(fakeRun({ state: "checks.checksIdle" }));
        rerenderWith(fakeRun({ state: "awaitingSession" }));
        expect(screen.getByTestId("device-onboarding-power-on-sheet")).toBeVisible();

        act(() => {
          jest.advanceTimersByTime(reconnectTimeoutMs);
        });

        expect(screen.getByTestId("device-onboarding-reconnect-failed-sheet")).toBeVisible();
      } finally {
        jest.useRealTimers();
      }
    });

    it("should show the power-on sheet and then the failed sheet while waiting for an updated device", () => {
      jest.useFakeTimers();
      try {
        const run = fakeRun({ state: "awaitingSessionAfterFirmwareUpdate" });
        renderFunnel(run);

        expect(screen.getByTestId("device-onboarding-power-on-sheet")).toBeVisible();

        act(() => {
          jest.advanceTimersByTime(reconnectTimeoutMs);
        });

        expect(screen.getByTestId("device-onboarding-reconnect-failed-sheet")).toBeVisible();
        fireEvent.click(screen.getByRole("button", { name: "Try again" }));
        expect(run.connect).toHaveBeenCalledWith();
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
