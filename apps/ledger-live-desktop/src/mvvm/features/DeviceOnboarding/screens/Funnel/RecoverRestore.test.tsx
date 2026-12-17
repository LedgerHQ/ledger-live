import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { OnboardingStep } from "@ledgerhq/live-common/hw/extractOnboardingState";
import { SeedPath } from "@features/platform-device-onboarding";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import RecoverPlayer from "~/renderer/screens/recover/Player";
import { RecoverRestoreRoutes } from "../../components/RecoverRestoreRoutes";
import { DEVICE_ONBOARDING_CONNECT_ROUTE } from "../../utils/routes";
import { DeviceOnboardingFunnel, type DeviceOnboardingFunnelProps } from "./DeviceOnboardingFunnel";

const mockPoll = jest.fn();
jest.mock("@ledgerhq/live-common/onboarding/hooks/useOnboardingStatePolling", () => ({
  useOnboardingStatePolling: (input: unknown) => mockPoll(input),
}));
jest.mock("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index"),
  useLocalLiveAppManifest: () => ({ id: "protect-test" }),
}));
jest.mock("~/renderer/components/WebRecoverPlayer", () => ({
  __esModule: true,
  default: ({ onClose }: { onClose: () => void }) => (
    <button onClick={onClose}>Close Recover</button>
  ),
}));

function CurrentRoute() {
  const { pathname, search } = useLocation();
  return <output data-testid="route">{pathname + search}</output>;
}

function renderSetup({ recover = true, services = true, applyExits = true } = {}) {
  const send = jest.fn(() => true);
  const actorRef = { current: null };
  const device = { deviceId: "setup-id", modelId: "nanoX", wired: true };
  const tree = (pollingPaused: boolean, state = "deviceSetup.restoreRecover") => {
    const context = {
      deviceModelId: DeviceModelId.NANO_X,
      onboardedOnEntry: false,
      pollingPaused,
    };
    const run: DeviceOnboardingFunnelProps["run"] = {
      state,
      context: context as DeviceOnboardingFunnelProps["run"]["context"],
      snapshot: {
        context: { ...context, seedPath: SeedPath.Recover, lastDeviceState: null },
      } as DeviceOnboardingFunnelProps["run"]["snapshot"],
      liveDevice: device,
      device: { sessionId: "setup-session", modelId: "nanoX", wired: true, name: "Nano X" },
      status: "running",
      error: null,
      actorRef,
      send,
      connect: jest.fn(),
      abortFirmwareReconnect: jest.fn(),
    };
    return (
      <>
        <CurrentRoute />
        <RecoverRestoreRoutes player={<RecoverPlayer />}>
          <Route
            path="/onboarding/*"
            element={
              <Routes>
                <Route
                  path="device-onboarding"
                  element={
                    <DeviceOnboardingFunnel
                      run={run}
                      status={run.status}
                      error={null}
                      wasReadOnlyAtEntry
                      applyExits={applyExits}
                      canContinue={false}
                      onContinue={jest.fn()}
                      onRetry={jest.fn()}
                      onClose={jest.fn()}
                    />
                  }
                />
              </Routes>
            }
          />
        </RecoverRestoreRoutes>
      </>
    );
  };
  const view = render(tree(false), {
    initialRoute: DEVICE_ONBOARDING_CONNECT_ROUTE,
    initialState: withFlagOverrides({
      deviceOnboarding: { enabled: true, params: { recover } },
      protectServicesDesktop: { enabled: services, params: { protectId: "protect-test" } },
    }),
  });
  return {
    send,
    user: view.user,
    update: (paused: boolean, state?: string) => view.rerender(tree(paused, state)),
  };
}

describe("Recover restore during setup", () => {
  beforeEach(() => {
    mockPoll.mockReset().mockReturnValue({ onboardingState: null });
  });

  it("waits for polling to stop and returns to the same setup without opening twice", async () => {
    const { send, update, user } = renderSetup();
    const host = screen.getByTestId("device-onboarding-flow-host");
    expect(send).toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
    expect(mockPoll).not.toHaveBeenCalled();

    update(true);
    expect(screen.getByTestId("route")).toHaveTextContent(
      "/recover/protect-test?redirectTo=restore&source=lld-onboarding-24",
    );
    expect(mockPoll).toHaveBeenCalledWith(
      expect.objectContaining({
        device: expect.objectContaining({ deviceId: "setup-id" }),
        stopPolling: false,
      }),
    );
    expect(send).not.toHaveBeenCalledWith({ type: "RESUME_POLLING" });

    await user.click(screen.getByRole("button", { name: "Close Recover" }));
    update(false);
    expect(screen.getByTestId("route")).toHaveTextContent(DEVICE_ONBOARDING_CONNECT_ROUTE);
    expect(screen.getByTestId("device-onboarding-flow-host")).toBe(host);
    expect(send.mock.calls).toEqual([[{ type: "PAUSE_POLLING" }], [{ type: "RESUME_POLLING" }]]);
  });

  it("returns when the device leaves the Recover step", () => {
    const { update, send } = renderSetup();
    mockPoll.mockReturnValue({ onboardingState: { currentOnboardingStep: OnboardingStep.Pin } });
    update(true);
    expect(screen.getByTestId("route")).toHaveTextContent(DEVICE_ONBOARDING_CONNECT_ROUTE);
    expect(send).toHaveBeenCalledWith({ type: "RESUME_POLLING" });
  });

  it("resumes setup if the step changes while it waits for the pause", () => {
    const { update, send } = renderSetup();
    update(true, "deviceSetup.pin");
    expect(mockPoll).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith({ type: "RESUME_POLLING" });
  });

  it.each([{ recover: false }, { services: false }, { applyExits: false }])(
    "does not pause or open Recover with %o",
    options => {
      const { send } = renderSetup(options);
      expect(send).not.toHaveBeenCalledWith({ type: "PAUSE_POLLING" });
      expect(mockPoll).not.toHaveBeenCalled();
    },
  );
});
