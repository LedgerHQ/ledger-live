import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { recoverNewSeedTestIds } from "@features/flow-device-onboarding/testing";
import type { UnseededFunnel } from "@features/flow-device-onboarding";
import { SeedPath } from "@features/platform-device-onboarding";
import { unseededProps } from "@features/platform-device-onboarding-analytics";
import { track } from "@shared/analytics";
import { act, fireEvent, render, screen, withFlagOverrides } from "tests/testSetup";
import { t } from "~/renderer/i18n/init";
import { OnboardingUseCase } from "~/renderer/components/Onboarding/OnboardingUseCase";
import { RecoverNewSeed } from "./RecoverNewSeed";

const mockNavigate = jest.fn();
jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

const FIRST_PHRASE_MS = 2000;
const NEXT_PHRASE_MS = 2300;

const stax: Device = { deviceId: "stax", modelId: DeviceModelId.stax, wired: true };
const nanoX: Device = { deviceId: "nanoX", modelId: DeviceModelId.nanoX, wired: true };

const funnel: UnseededFunnel = {
  props: unseededProps(stax.modelId as never, SeedPath.NewSeed),
  status: { ledgerSyncEligible: true, firmwareUpdateAvailability: "no" },
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

function renderPitch({
  device = stax,
  detailedDrawer = false,
  wasReadOnlyAtEntry = true,
  suspendSheets = false,
}: {
  device?: Device;
  detailedDrawer?: boolean;
  wasReadOnlyAtEntry?: boolean;
  suspendSheets?: boolean;
} = {}) {
  const handlers = {
    trackUnseededDone: jest.fn(),
    onContinue: jest.fn(),
    onClose: jest.fn(),
  };
  const view = render(
    <RecoverNewSeed
      funnel={funnel}
      device={device}
      wasReadOnlyAtEntry={wasReadOnlyAtEntry}
      suspendSheets={suspendSheets}
      {...handlers}
    />,
    {
      initialState: {
        ...withFlagOverrides({
          protectServicesDesktop: { enabled: true },
          recoverDetailedDrawerOnboarding: { enabled: detailedDrawer },
        }),
        settings: {
          hasCompletedOnboarding: false,
          lastOnboardedDevice: null,
          hasBeenUpsoldRecover: false,
          hasBeenRedirectedToPostOnboarding: true,
        },
      },
    },
  );
  act(() => void jest.advanceTimersByTime(FIRST_PHRASE_MS));
  act(() => void jest.advanceTimersByTime(NEXT_PHRASE_MS));
  act(() => void jest.advanceTimersByTime(NEXT_PHRASE_MS));
  return { ...view, ...handlers };
}

const click = (testId: string) => fireEvent.click(screen.getByTestId(testId));

describe("RecoverNewSeed (desktop)", () => {
  it("goes on when the user skips, and leaves the onboarding as it is", () => {
    const { store, onContinue, trackUnseededDone } = renderPitch();

    click(recoverNewSeedTestIds.skip);

    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(trackUnseededDone).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
  });

  it("adds the Recover post-onboarding action, sends its event and goes on on Remind me later", () => {
    const { store, onContinue } = renderPitch({ detailedDrawer: true });

    click(recoverNewSeedTestIds.protect);
    click(recoverNewSeedTestIds.sheetRemind);

    expect(store.getState().postOnboarding.actionsToComplete).toContain(
      PostOnboardingActionId.recover,
    );
    expect(track).toHaveBeenCalledWith(
      "recover_deferred_from_new_seed",
      expect.objectContaining({ page: "Recover new seed" }),
    );
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("asks to leave from the close button", () => {
    const { onClose } = renderPitch();

    fireEvent.click(screen.getByRole("button", { name: t("deviceOnboarding.checks.close") }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("hides the detail dialog while the quit confirmation is open", () => {
    const { rerender, ...rest } = renderPitch({ detailedDrawer: true });
    click(recoverNewSeedTestIds.protect);
    expect(screen.getByTestId(recoverNewSeedTestIds.sheet)).toBeVisible();

    rerender(
      <RecoverNewSeed
        funnel={funnel}
        device={stax}
        wasReadOnlyAtEntry
        suspendSheets
        trackUnseededDone={rest.trackUnseededDone}
        onContinue={rest.onContinue}
        onClose={rest.onClose}
      />,
    );

    expect(screen.queryByTestId(recoverNewSeedTestIds.sheet)).toBeNull();
  });

  describe("opening Recover", () => {
    it("opens the detail dialog first with the flag on, without leaving yet", () => {
      const { trackUnseededDone } = renderPitch({ detailedDrawer: true });

      click(recoverNewSeedTestIds.protect);

      expect(screen.getByTestId(recoverNewSeedTestIds.sheet)).toBeVisible();
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(trackUnseededDone).not.toHaveBeenCalled();
    });

    it("completes the onboarding and lands on the touchscreen Recover page for a Stax", () => {
      const { store, trackUnseededDone } = renderPitch({ device: stax });

      click(recoverNewSeedTestIds.protect);

      const { settings } = store.getState();
      expect(trackUnseededDone).toHaveBeenCalledTimes(1);
      expect(settings.hasCompletedOnboarding).toBe(true);
      expect(settings.lastOnboardedDevice).toEqual(stax);
      expect(settings.hasBeenUpsoldRecover).toBe(true);
      expect(settings.hasBeenRedirectedToPostOnboarding).toBe(false);
      expect(settings.onboardingUseCase).toBe(OnboardingUseCase.connectDevice);
      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringMatching(/^\/recover\/.*ajs_recover_campaign=touchscreen-onboarding/),
      );
    });

    it("opens the same page from Get started now, with the flag on", () => {
      const { store, trackUnseededDone } = renderPitch({ device: stax, detailedDrawer: true });

      click(recoverNewSeedTestIds.protect);
      click(recoverNewSeedTestIds.sheetStart);

      expect(trackUnseededDone).toHaveBeenCalledTimes(1);
      expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringMatching(/^\/recover\/.*ajs_recover_campaign=touchscreen-onboarding/),
      );
    });

    it("lands on the upsell page of the existing Desktop upsell for a Nano X", () => {
      const { store } = renderPitch({ device: nanoX });

      click(recoverNewSeedTestIds.protect);

      expect(store.getState().settings.hasBeenUpsoldRecover).toBe(true);
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringMatching(/^\/recover\/.*ajs_recover_campaign=recover-launch/),
      );
    });

    it("keeps what the user already did when the onboarding was not read only", () => {
      const { store } = renderPitch({ wasReadOnlyAtEntry: false });

      click(recoverNewSeedTestIds.protect);

      const { settings } = store.getState();
      expect(settings.hasCompletedOnboarding).toBe(true);
      expect(settings.hasBeenRedirectedToPostOnboarding).toBe(true);
      expect(settings.hasBeenUpsoldRecover).toBe(true);
    });
  });
});
