import React from "react";
import { render, screen, waitFor } from "tests/testSetup";
import {
  resetTrackingPages,
  setAnalytics,
  setEnabledFn,
  setExtraPropsFn,
  type Analytics,
} from "@shared/analytics";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import { DeviceOnboardingFunnel } from "./DeviceOnboardingFunnel";

jest.mock("@shared/analytics", () => jest.requireActual("@shared/analytics"));

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => jest.fn(),
}));

type FakeRun = DeviceOnboardingQaFunnelProps["run"];

const seededContext = {
  onboardedOnEntry: true,
  deviceModelId: "nanoX",
  offerSync: true,
  firmware: null,
  firmwareVersion: "2.4.0",
  firmwareVersionOnEntry: "2.4.0",
  checksPaused: true,
};

const run = {
  state: "checks.checksIdle",
  context: seededContext,
  snapshot: { context: seededContext },
  liveDevice: { deviceId: "nano-x-id", deviceName: "Nano X 1A2B", modelId: "nanoX", wired: true },
  status: "running",
  error: null,
  send: jest.fn(),
  connect: jest.fn(),
  abortFirmwareReconnect: jest.fn(),
} as unknown as FakeRun;

describe("DeviceOnboardingFunnel analytics payload", () => {
  const client = { track: jest.fn() } satisfies Analytics;

  beforeEach(() => {
    client.track.mockClear();
    resetTrackingPages();
    setAnalytics(client);
    setEnabledFn(() => true);
    setExtraPropsFn(() => ({ platform: "desktop", appVersion: "1.2.3" }));
  });

  afterEach(() => {
    setAnalytics(undefined);
    setEnabledFn(undefined);
    setExtraPropsFn(undefined);
  });

  it("should deliver the seeded events with the lld platform, not the global desktop one", async () => {
    render(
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

    await waitFor(() =>
      expect(client.track).toHaveBeenCalledWith(
        "onboarding_started",
        expect.objectContaining({ platform: "lld", appVersion: "1.2.3" }),
      ),
    );
    await waitFor(() =>
      expect(client.track).toHaveBeenCalledWith(
        "Page Genuine Check",
        expect.objectContaining({ platform: "lld", appVersion: "1.2.3" }),
      ),
    );
    expect(screen.getByTestId("device-onboarding-qa-status")).toBeVisible();
    const delivered = client.track.mock.calls.map(([, properties]) => properties);
    expect(delivered.every(properties => !("overrideExtraProps" in properties))).toBe(true);
  });
});
