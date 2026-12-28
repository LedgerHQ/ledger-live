import React from "react";
import { render, screen, within } from "tests/testSetup";
import {
  getCurrentTrackingPage,
  getPreviousTrackingPage,
  resetTrackingPages,
  track,
  trackPage,
} from "@shared/analytics";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import { DeviceOnboardingFunnel } from "./DeviceOnboardingFunnel";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(jest.requireActual("@shared/analytics").trackPage),
}));

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => jest.fn(),
}));

type FakeRun = DeviceOnboardingQaFunnelProps["run"];

const seededProps = {
  platform: "lld",
  sourceFlow: "onboarding",
  "onboarding type": "seeded device",
  seedConfiguration: "already_seeded",
  deviceType: "nanoX",
};

const seededContext = {
  onboardedOnEntry: true,
  deviceModelId: "nanoX",
  offerSync: true,
  firmware: null,
  firmwareVersion: "2.4.0",
  firmwareVersionOnEntry: "2.4.0",
  checksPaused: true,
};

function seededRun(state: string, overrides: Partial<FakeRun> = {}): FakeRun {
  return {
    state,
    context: seededContext,
    snapshot: { context: seededContext },
    liveDevice: { deviceId: "nano-x-id", deviceName: "Nano X 1A2B", modelId: "nanoX", wired: true },
    status: "running",
    error: null,
    send: jest.fn(),
    connect: jest.fn(),
    abortFirmwareReconnect: jest.fn(),
    ...overrides,
  } as unknown as FakeRun;
}

function renderSeededFunnel(run: FakeRun) {
  return render(
    <DeviceOnboardingFunnel
      wasReadOnlyAtEntry
      applyExits={false}
      status={run.status}
      error={run.error}
      canContinue={false}
      run={run}
      onContinue={jest.fn()}
      onRetry={jest.fn()}
      onClose={jest.fn()}
    />,
  );
}

const trackedEvents = (name: string) =>
  jest
    .mocked(track)
    .mock.calls.filter(([event]) => event === name)
    .map(([, properties]) => properties);

const pausePage = "Drawer : Pause setup confirmation";

const clicks = () =>
  trackedEvents("button_clicked").map(properties => {
    const { button, page } = properties as { button?: string; page?: string };
    return { button, page };
  });

const clickedButtons = () =>
  trackedEvents("button_clicked").map(properties => (properties as { button?: string }).button);

const trackedPages = (category: string) =>
  jest
    .mocked(trackPage)
    .mock.calls.filter(([page]) => page.category === category)
    .map(([page]) => page.props);

describe("DeviceOnboardingFunnel tracking", () => {
  beforeEach(() => {
    jest.mocked(track).mockClear();
    jest.mocked(trackPage).mockClear();
    resetTrackingPages();
  });

  it("should send the Genuine Check page with the desktop platform and the seeded properties", () => {
    renderSeededFunnel(seededRun("checks.checksIdle"));

    expect(trackedPages("Genuine Check")).toEqual([expect.objectContaining(seededProps)]);
  });

  it("should send the onboarding start once, whatever the number of renders", () => {
    const run = seededRun("checks.checksIdle");
    const { rerender } = renderSeededFunnel(run);

    rerender(
      <DeviceOnboardingFunnel
        wasReadOnlyAtEntry
        applyExits={false}
        status={run.status}
        error={run.error}
        canContinue={false}
        run={seededRun("checks.checksIdle")}
        onContinue={jest.fn()}
        onRetry={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(trackedEvents("onboarding_started")).toEqual([
      expect.objectContaining({ ...seededProps, ledger_sync_eligibility: "yes" }),
    ]);
  });

  describe("pause setup dialog", () => {
    it("should send the Pause setup page when the user asks to quit before the genuine check", async () => {
      const { user } = renderSeededFunnel(seededRun("checks.checksIdle"));

      await user.click(screen.getByRole("button", { name: "Close" }));

      expect(trackedPages("Drawer : Pause setup confirmation")).toEqual([
        expect.objectContaining(seededProps),
      ]);
    });

    it("should send Continue setup when the user keeps going", async () => {
      const { user } = renderSeededFunnel(seededRun("checks.checksIdle"));
      await user.click(screen.getByRole("button", { name: "Close" }));

      await user.click(screen.getByTestId("device-onboarding-quit-confirmation-continue"));

      expect(clicks()).toEqual([
        { button: "close", page: undefined },
        { button: "Continue setup", page: pausePage },
      ]);
    });

    it("should not send Continue setup when the dialog is closed from its cross", async () => {
      const { user } = renderSeededFunnel(seededRun("checks.checksIdle"));
      await user.click(screen.getByRole("button", { name: "Close" }));

      await user.click(
        within(screen.getByTestId("device-onboarding-quit-confirmation")).getByRole("button", {
          name: /close/i,
        }),
      );

      expect(clickedButtons()).toEqual(["close"]);
    });

    it("should keep the checks page as the current page, so the next event is not attributed to the dialog", async () => {
      const { user } = renderSeededFunnel(seededRun("checks.checksIdle"));
      await user.click(screen.getByRole("button", { name: "Close" }));
      await user.click(screen.getByTestId("device-onboarding-quit-confirmation-continue"));

      expect(getCurrentTrackingPage()).toBe("Genuine Check");
      expect(getPreviousTrackingPage()).not.toBe("Drawer : Pause setup confirmation");
    });

    it("should send Leave without saving when the user leaves, and quit the machine", async () => {
      const run = seededRun("checks.checksIdle");
      const { user } = renderSeededFunnel(run);
      await user.click(screen.getByRole("button", { name: "Close" }));

      await user.click(screen.getByTestId("device-onboarding-quit-confirmation-leave"));

      expect(clicks()).toEqual([
        { button: "close", page: undefined },
        { button: "Leave without saving", page: pausePage },
      ]);
      expect(run.send).toHaveBeenCalledWith({ type: "QUIT" });
    });
  });
});
