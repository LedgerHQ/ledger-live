import React from "react";
import { DeviceModelId as DmkDeviceModelId } from "@ledgerhq/device-management-kit";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { UnseededFunnel } from "@features/flow-device-onboarding";
import { SeedPath } from "@features/platform-device-onboarding";
import { unseededProps } from "@features/platform-device-onboarding-analytics";
import { track } from "@shared/analytics";
import { act, render, screen, withFlagOverrides } from "tests/testSetup";
import { saveSettings } from "~/renderer/actions/settings";
import { OnboardingUseCase } from "~/renderer/components/Onboarding/OnboardingUseCase";
import { t } from "~/renderer/i18n/init";
import { useUnseededDoneTracking } from "../../hooks/useUnseededDoneTracking";
import { UnseededSuccess } from "../UnseededSuccess/UnseededSuccess";
import { Success } from "./Success";

const mockNavigate = jest.fn();
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

const mockOpenRecover = jest.fn();
jest.mock("~/renderer/hooks/useAutoRedirectToPostOnboarding/useOpenRecoverCallback", () => ({
  useOpenRecoverCallback: () => mockOpenRecover,
}));

const mockOpenPostOnboarding = jest.fn();
jest.mock("~/renderer/hooks/useAutoRedirectToPostOnboarding/useOpenPostOnboardingCallback", () => ({
  useOpenPostOnboardingCallback: () => mockOpenPostOnboarding,
}));

jest.mock("~/renderer/actions/settings", () => {
  const actual = jest.requireActual<typeof import("~/renderer/actions/settings")>(
    "~/renderer/actions/settings",
  );
  return { ...actual, saveSettings: jest.fn(actual.saveSettings) };
});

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
    seedPath: SeedPath.NewSeed,
    seedConfiguration: "new_seed",
    onboardingUseCase: OnboardingUseCase.setupDevice,
  },
  {
    name: "UnseededSuccess (restore)",
    Screen: UnseededSuccess,
    seedPath: SeedPath.RestorePhrase,
    seedConfiguration: "restore_seed",
    onboardingUseCase: OnboardingUseCase.recoveryPhrase,
  },
] as const;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

function renderScreen(
  { Screen, seedPath }: (typeof screens)[number],
  {
    wasReadOnlyAtEntry = true,
    sawRecoverPitch = false,
    recoverInOnboarding = false,
    recoverUpsellEnabled = false,
  } = {},
) {
  const funnel: UnseededFunnel = {
    props: unseededProps(DmkDeviceModelId.STAX, seedPath),
    status: { ledgerSyncEligible: true, firmwareUpdateAvailability: "no" },
  };

  function Harness() {
    const trackUnseededDone = useUnseededDoneTracking({
      funnel,
      firmwareKind: null,
      syncOffered: true,
    });
    return (
      <Screen
        device={stax}
        seedPath={seedPath}
        wasReadOnlyAtEntry={wasReadOnlyAtEntry}
        sawRecoverPitch={sawRecoverPitch}
        trackUnseededDone={trackUnseededDone}
      />
    );
  }
  const { store, user } = render(<Harness />, {
    userEventOptions: { advanceTimers: jest.advanceTimersByTime },
    initialState: {
      ...withFlagOverrides({
        deviceOnboarding: { enabled: true, params: { recover: recoverInOnboarding } },
        recoverUpsellPostOnboarding: {
          enabled: recoverUpsellEnabled,
          params: { deviceIds: [DeviceModelId.stax] },
        },
      }),
      settings: {
        hasCompletedOnboarding: false,
        lastOnboardedDevice: null,
        hasBeenUpsoldRecover: false,
        hasBeenRedirectedToPostOnboarding: true,
        onboardingUseCase: null,
      },
    },
  });
  act(() => void jest.advanceTimersByTime(PHRASE_READING_MS * 5));
  const finishButton = screen.getByRole("button", {
    name: t("deviceOnboarding.karaoke.success.cta"),
  });
  return { store, user, finishButton };
}

const doneEvents = () =>
  jest.mocked(track).mock.calls.filter(([event]) => event === "onboarding_done");

describe.each(screens)("$name (desktop)", scenario => {
  const { seedConfiguration, onboardingUseCase } = scenario;

  it("does not finish automatically after the last phrase", () => {
    const { store } = renderScreen(scenario);

    expect(doneEvents()).toHaveLength(0);
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockOpenRecover).not.toHaveBeenCalled();
    expect(mockOpenPostOnboarding).not.toHaveBeenCalled();
  });

  it("sends onboarding_done once, completes the onboarding and saves the use case", async () => {
    const { store, user, finishButton } = renderScreen(scenario);

    await user.click(finishButton);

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

  it("opens post-onboarding for a read-only user when the Recover upsell is disabled", async () => {
    const { user, finishButton } = renderScreen(scenario);

    await user.click(finishButton);

    expect(mockOpenPostOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({ deviceModelId: stax.modelId }),
    );
    expect(mockOpenRecover).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("lands on the portfolio when the user was not read-only at entry", async () => {
    const { store, user, finishButton } = renderScreen(scenario, { wasReadOnlyAtEntry: false });

    await user.click(finishButton);

    expect(store.getState().settings.hasBeenRedirectedToPostOnboarding).toBe(true);
    expect(mockOpenRecover).not.toHaveBeenCalled();
    expect(mockOpenPostOnboarding).not.toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith("/");
  });

  it("opens post-onboarding instead of offering Recover again after the pitch", async () => {
    const { store, user, finishButton } = renderScreen(scenario, {
      recoverUpsellEnabled: true,
      sawRecoverPitch: true,
    });

    await user.click(finishButton);

    expect(store.getState().settings.hasBeenUpsoldRecover).toBe(true);
    expect(mockOpenPostOnboarding).toHaveBeenCalledTimes(1);
    expect(mockOpenRecover).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("should open post-onboarding without an upsell when in-flow Recover is enabled even without a pitch", async () => {
    const { user, finishButton } = renderScreen(scenario, {
      recoverUpsellEnabled: true,
      recoverInOnboarding: true,
    });

    await user.click(finishButton);

    expect(mockOpenPostOnboarding).toHaveBeenCalledTimes(1);
    expect(mockOpenRecover).not.toHaveBeenCalled();
  });

  it("offers Recover to an eligible user when in-flow Recover is disabled", async () => {
    const { store, user, finishButton } = renderScreen(scenario, { recoverUpsellEnabled: true });

    await user.click(finishButton);

    expect(store.getState().settings.hasBeenUpsoldRecover).toBe(false);
    expect(mockOpenRecover).toHaveBeenCalledTimes(1);
    expect(mockOpenPostOnboarding).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("does nothing on a second press: no second event and no second completion", async () => {
    const { store, user, finishButton } = renderScreen(scenario);

    await user.click(finishButton);
    await user.click(finishButton);

    expect(doneEvents()).toHaveLength(1);
    expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
    expect(
      jest.mocked(saveSettings).mock.calls.filter(([settings]) => settings.hasCompletedOnboarding),
    ).toHaveLength(1);
    expect(mockOpenPostOnboarding).toHaveBeenCalledTimes(1);
  });
});
