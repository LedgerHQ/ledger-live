import React from "react";
import { render, screen } from "tests/testSetup";
import { track, trackPage } from "@shared/analytics";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import { SeedPath } from "@features/platform-device-onboarding";
import { DeviceOnboardingFunnel } from "./DeviceOnboardingFunnel";

const mockNavigate = jest.fn();
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

type FakeRun = DeviceOnboardingQaFunnelProps["run"];

const nanoX = {
  deviceId: "nano-x-id",
  deviceName: "Nano X 1A2B",
  modelId: "nanoX",
  wired: true,
};

// The machine always holds these keys: the funnel reads them on every state.
const unseededContext = {
  onboardedOnEntry: false,
  deviceModelId: "nanoX",
  firmwareVersion: "2.6.1",
  firmwareVersionOnEntry: "2.6.1",
  currentSetupStep: null,
  seedPath: null,
  lastDeviceState: null,
  recoveryKeyBackupOpen: false,
};

/** The machine state and context the funnel reads: `snapshot.context` mirrors `context`. */
// The run's actor: a new one is a new device, which starts the funnel over.
const runActor = { current: {} };

function runIn(state: string, context: Record<string, unknown> = unseededContext): FakeRun {
  return {
    state,
    context,
    snapshot: { context },
    liveDevice: nanoX,
    status: "running",
    error: null,
    actorRef: runActor,
    send: jest.fn(() => true),
    connect: jest.fn(),
    abortFirmwareReconnect: jest.fn(),
  } as unknown as FakeRun;
}

function renderFunnel(initial: FakeRun) {
  const props = {
    wasReadOnlyAtEntry: false,
    applyExits: true,
    status: initial.status,
    error: initial.error,
    canContinue: false,
    run: initial,
    onContinue: jest.fn(),
    onRetry: jest.fn(),
    onClose: jest.fn(),
  } as unknown as DeviceOnboardingQaFunnelProps;
  const view = render(<DeviceOnboardingFunnel {...props} />);
  return (next: FakeRun) =>
    view.rerender(
      <DeviceOnboardingFunnel {...props} run={next} status={next.status} error={next.error} />,
    );
}

/** The category of each page sent, in order: a page is one `trackPage` call. */
function pagesSent(): string[] {
  return jest.mocked(trackPage).mock.calls.map(([page]) => page.category ?? "");
}

function milestonesSent(): string[] {
  return jest.mocked(track).mock.calls.map(([event]) => event);
}

describe("DeviceOnboardingFunnel tracking (unseeded device)", () => {
  beforeEach(() => {
    jest.mocked(track).mockClear();
    jest.mocked(trackPage).mockClear();
  });

  it("should send the unseeded events with the lld platform, as the seeded funnel does", () => {
    renderFunnel(runIn("awaitingStart"));

    expect(jest.mocked(track).mock.calls[0]).toEqual([
      "onboarding_started",
      expect.objectContaining({ platform: "lld" }),
    ]);
    expect(jest.mocked(trackPage).mock.calls[0][0]).toEqual(
      expect.objectContaining({ props: expect.objectContaining({ platform: "lld" }) }),
    );
  });

  it("should send the start milestone before the intro page, once each", () => {
    renderFunnel(runIn("awaitingStart"));

    expect(milestonesSent()).toEqual(["onboarding_started"]);
    expect(pagesSent()).toEqual(["Unseeded - Karaoke intro"]);
    expect(jest.mocked(track).mock.invocationCallOrder[0]).toBeLessThan(
      jest.mocked(trackPage).mock.invocationCallOrder[0],
    );
  });

  it("should not send the intro page again when the device locks and unlocks during the intro", () => {
    const rerenderWith = renderFunnel(runIn("awaitingStart"));

    rerenderWith(runIn("deviceLocked"));
    expect(screen.getByTestId("device-onboarding-karaoke")).toBeVisible();
    expect(screen.getByTestId("device-onboarding-unlock-sheet")).toBeVisible();

    rerenderWith(runIn("readingState"));
    rerenderWith(runIn("awaitingStart"));

    expect(pagesSent()).toEqual(["Unseeded - Karaoke intro"]);
    expect(milestonesSent()).toEqual(["onboarding_started"]);
  });

  it("should send the intro page again for a second device that quit on the intro of the first", () => {
    const rerenderWith = renderFunnel(runIn("awaitingStart"));

    rerenderWith({ ...runIn("awaitingStart"), actorRef: { current: {} } } as FakeRun);

    expect(pagesSent()).toEqual(["Unseeded - Karaoke intro", "Unseeded - Karaoke intro"]);
    expect(milestonesSent()).toEqual(["onboarding_started", "onboarding_started"]);
  });

  it("should send the new seed pages in order, then the setup success and the setup finished milestone", () => {
    const newSeed = { ...unseededContext, seedPath: SeedPath.NewSeed };
    const rerenderWith = renderFunnel(runIn("awaitingStart"));

    rerenderWith(runIn("deviceSetup.pin"));
    rerenderWith(runIn("deviceSetup.setupChoice"));
    rerenderWith(runIn("deviceSetup.newSeed", newSeed));
    rerenderWith(runIn("setupExit", newSeed));

    expect(pagesSent()).toEqual([
      "Unseeded - Karaoke intro",
      "Pin setup",
      "Choice of setup",
      "Secret Recovery Phrase - Start",
      "Secret Recovery Phrase - Success",
    ]);
    expect(milestonesSent()).toEqual(["onboarding_started", "onboarding_device_setup_finished"]);
  });

  it("should send the restore pages and the restore success once", () => {
    const restore = { ...unseededContext, seedPath: SeedPath.RestorePhrase };
    const rerenderWith = renderFunnel(runIn("awaitingStart"));

    rerenderWith(runIn("deviceSetup.restoreChoice"));
    rerenderWith(runIn("deviceSetup.restoreWords", restore));
    rerenderWith(runIn("setupExit", restore));

    expect(pagesSent()).toEqual([
      "Unseeded - Karaoke intro",
      "Restore - choice of setup",
      "Restore - Secret Recovery Phrase - Start",
      "Restore - Secret Recovery Phrase - Success",
    ]);
    expect(milestonesSent()).toEqual(["onboarding_started", "onboarding_device_setup_finished"]);
  });
});
