import React from "react";
import { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import {
  successKaraokeTestIds,
  unseededSuccessKaraokeTestIds,
} from "@features/flow-device-onboarding/testing";
import type { UnseededFunnel } from "@features/flow-device-onboarding";
import { SeedPath } from "@features/platform-device-onboarding";
import { unseededProps } from "@features/platform-device-onboarding-analytics";
import { track } from "@shared/analytics";
import { act, fireEvent, render, screen, withFlagOverrides } from "tests/testSetup";
import { OnboardingUseCase } from "~/renderer/components/Onboarding/OnboardingUseCase";
import { useUnseededDoneTracking } from "../../hooks/useUnseededDoneTracking";
import { UnseededSuccess } from "../UnseededSuccess/UnseededSuccess";
import { Success } from "./Success";

const mockNavigate = jest.fn();
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

const mockRedirectToPostOnboarding = jest.fn();
jest.mock("~/renderer/hooks/useAutoRedirectToPostOnboarding", () => ({
  useRedirectToPostOnboardingCallback: () => mockRedirectToPostOnboarding,
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
  getPreviousTrackingPage: jest.fn(() => "Success"),
}));

const PHRASE_READING_MS = 2200;

const stax: Device = { deviceId: "stax", modelId: DeviceModelId.stax, wired: true };

const screens = [
  {
    name: "Success (new seed)",
    Screen: Success,
    testIds: successKaraokeTestIds,
    seedPath: SeedPath.NewSeed,
    seedConfiguration: "new_seed",
    onboardingUseCase: OnboardingUseCase.setupDevice,
  },
  {
    name: "UnseededSuccess (restore)",
    Screen: UnseededSuccess,
    testIds: unseededSuccessKaraokeTestIds,
    seedPath: SeedPath.RestorePhrase,
    seedConfiguration: "restore_seed",
    onboardingUseCase: OnboardingUseCase.recoveryPhrase,
  },
] as const;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockRedirectToPostOnboarding.mockReturnValue(false);
});

afterEach(() => {
  jest.useRealTimers();
});

function renderScreen(
  { Screen, seedPath, onboardingUseCase }: (typeof screens)[number],
  { wasReadOnlyAtEntry = true, sawRecoverPitch = false } = {},
) {
  const funnel: UnseededFunnel = {
    props: unseededProps(DmkDeviceModelId.STAX, seedPath),
    status: { ledgerSyncEligible: true, firmwareUpdateAvailability: "no" },
  };

  function Harness() {
    const trackUnseededDone = useUnseededDoneTracking({ funnel, firmwareKind: null });
    return (
      <Screen
        device={stax}
        wasReadOnlyAtEntry={wasReadOnlyAtEntry}
        sawRecoverPitch={sawRecoverPitch}
        trackUnseededDone={trackUnseededDone}
      />
    );
  }
  const view = render(<Harness />, {
    initialState: {
      ...withFlagOverrides({}),
      settings: {
        hasCompletedOnboarding: false,
        lastOnboardedDevice: null,
        hasBeenUpsoldRecover: false,
        hasBeenRedirectedToPostOnboarding: true,
        onboardingUseCase,
      },
    },
  });
  act(() => void jest.advanceTimersByTime(PHRASE_READING_MS * 5));
  return view;
}

const doneEvents = () =>
  jest.mocked(track).mock.calls.filter(([event]) => event === "onboarding_done");

describe.each(screens)("$name (desktop)", scenario => {
  const { testIds, seedConfiguration, onboardingUseCase } = scenario;

  it("finishes on Explore now only: nothing happens when the last phrase has been shown", () => {
    const { store } = renderScreen(scenario);

    expect(doneEvents()).toHaveLength(0);
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockRedirectToPostOnboarding).not.toHaveBeenCalled();
  });

  it("sends onboarding_done once, completes the onboarding and keeps the use case", () => {
    const { store } = renderScreen(scenario);

    fireEvent.click(screen.getByTestId(testIds.action));

    expect(doneEvents()).toEqual([
      [
        "onboarding_done",
        expect.objectContaining({
          seedConfiguration,
          ledger_sync_done: "no",
          firmware_update_done: "no",
        }),
      ],
    ]);
    expect(store.getState().settings).toMatchObject({
      hasCompletedOnboarding: true,
      lastOnboardedDevice: stax,
      hasBeenRedirectedToPostOnboarding: false,
      hasBeenUpsoldRecover: false,
      onboardingUseCase,
    });
  });

  it("lands on the post-onboarding redirect of the completion for a read-only user", () => {
    mockRedirectToPostOnboarding.mockReturnValue(true);
    renderScreen(scenario);

    fireEvent.click(screen.getByTestId(testIds.action));

    expect(mockRedirectToPostOnboarding).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("lands on the portfolio when the user was not read-only at entry", () => {
    const { store } = renderScreen(scenario, { wasReadOnlyAtEntry: false });

    fireEvent.click(screen.getByTestId(testIds.action));

    expect(store.getState().settings.hasBeenRedirectedToPostOnboarding).toBe(true);
    expect(mockRedirectToPostOnboarding).not.toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  it("marks Recover as offered when the user saw the pitch, so the landing offers no second upsell", () => {
    mockRedirectToPostOnboarding.mockImplementation(() => {
      mockNavigate("/post-onboarding-hub");
      return true;
    });
    const { store } = renderScreen(scenario, { sawRecoverPitch: true });

    fireEvent.click(screen.getByTestId(testIds.action));

    expect(store.getState().settings.hasBeenUpsoldRecover).toBe(true);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith("/post-onboarding-hub");
  });

  it("leaves Recover not offered when the user did not see the pitch", () => {
    const { store } = renderScreen(scenario, { sawRecoverPitch: false });

    fireEvent.click(screen.getByTestId(testIds.action));

    expect(store.getState().settings.hasBeenUpsoldRecover).toBe(false);
  });

  it("does nothing on a second press: no second event and no second completion", () => {
    mockRedirectToPostOnboarding.mockReturnValue(true);
    renderScreen(scenario);

    fireEvent.click(screen.getByTestId(testIds.action));
    fireEvent.click(screen.getByTestId(testIds.action));

    expect(doneEvents()).toHaveLength(1);
    expect(mockRedirectToPostOnboarding).toHaveBeenCalledTimes(1);
  });
});
