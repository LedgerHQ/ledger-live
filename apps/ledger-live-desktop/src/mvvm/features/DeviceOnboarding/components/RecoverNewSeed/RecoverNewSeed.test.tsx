import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { PostOnboardingActionId } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { recoverNewSeedTestIds } from "@features/flow-device-onboarding/testing";
import type { UnseededFunnel } from "@features/flow-device-onboarding";
import { SeedPath } from "@features/platform-device-onboarding";
import { unseededProps } from "@features/platform-device-onboarding-analytics";
import { track } from "@shared/analytics";
import { act, render, screen, withFlagOverrides } from "tests/testSetup";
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

const PHRASE_READING_MS = 2200;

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
      userEventOptions: { advanceTimers: jest.advanceTimersByTime },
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
          onboardingUseCase: OnboardingUseCase.setupDevice,
        },
      },
    },
  );
  act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));
  act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));
  act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));
  return { ...view, ...handlers };
}

describe("RecoverNewSeed (desktop)", () => {
  it("goes on when the user skips, and leaves the onboarding as it is", async () => {
    const { user, store, onContinue } = renderPitch();

    await user.click(
      screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.skip") }),
    );

    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
  });

  it("adds the Recover post-onboarding action, sends its event and goes on on Remind me later", async () => {
    const { user, store, onContinue } = renderPitch({ detailedDrawer: true });

    await user.click(
      screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.protect") }),
    );
    await user.click(
      screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.sheet.remindLater") }),
    );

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

  it("asks to leave from the close button", async () => {
    const { user, onClose } = renderPitch();

    await user.click(screen.getByRole("button", { name: t("deviceOnboarding.checks.close") }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("hides the detail dialog while the quit confirmation is open", async () => {
    const { user, rerender, ...rest } = renderPitch({ detailedDrawer: true });
    await user.click(
      screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.protect") }),
    );
    expect(screen.getByTestId(recoverNewSeedTestIds.sheet)).toBeVisible();

    rerender(
      <RecoverNewSeed
        funnel={funnel}
        device={stax}
        wasReadOnlyAtEntry
        suspendSheets
        onContinue={rest.onContinue}
        onClose={rest.onClose}
      />,
    );

    expect(screen.queryByTestId(recoverNewSeedTestIds.sheet)).toBeNull();
  });

  describe("opening Recover", () => {
    it("opens the detail dialog first with the flag on, without leaving yet", async () => {
      const { user, store } = renderPitch({ detailedDrawer: true });

      await user.click(
        screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.protect") }),
      );

      expect(screen.getByTestId(recoverNewSeedTestIds.sheet)).toBeVisible();
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
    });

    it("saves the Stax and opens Recover over setup", async () => {
      const { user, store } = renderPitch({ device: stax });

      await user.click(
        screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.protect") }),
      );

      const { settings } = store.getState();
      expect(settings.hasCompletedOnboarding).toBe(true);
      expect(settings.lastOnboardedDevice).toEqual(stax);
      expect(settings.hasBeenUpsoldRecover).toBe(true);
      expect(settings.hasBeenRedirectedToPostOnboarding).toBe(false);
      expect(settings.onboardingUseCase).toBe(OnboardingUseCase.setupDevice);
      expect(mockNavigate).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringMatching(/^\/recover\/.*ajs_recover_campaign=touchscreen-onboarding/),
        {
          replace: true,
          state: {
            deviceOnboardingLocation: expect.any(Object),
            newSeedCompletion: expect.objectContaining({ wasReadOnlyAtEntry: true }),
            setupDevice: stax,
            deviceId: stax.deviceId,
          },
        },
      );
    });

    it("opens the same page from Get started now, with the flag on", async () => {
      const { user, store } = renderPitch({
        device: stax,
        detailedDrawer: true,
      });

      await user.click(
        screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.protect") }),
      );
      await user.click(
        screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.sheet.start") }),
      );

      expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringMatching(/^\/recover\/.*ajs_recover_campaign=touchscreen-onboarding/),
        { replace: true, state: expect.objectContaining({ setupDevice: stax }) },
      );
    });

    it("lands on the upsell page of the existing Desktop upsell for a Nano X", async () => {
      const { user, store } = renderPitch({ device: nanoX });

      await user.click(
        screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.protect") }),
      );

      expect(store.getState().settings.hasBeenUpsoldRecover).toBe(true);
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringMatching(/^\/recover\/.*ajs_recover_campaign=recover-launch/),
        { replace: true, state: expect.objectContaining({ setupDevice: nanoX }) },
      );
    });

    it("keeps what the user already did when the onboarding was not read only", async () => {
      const { user, store } = renderPitch({ wasReadOnlyAtEntry: false });

      await user.click(
        screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.protect") }),
      );

      const { settings } = store.getState();
      expect(settings.hasCompletedOnboarding).toBe(true);
      expect(settings.hasBeenRedirectedToPostOnboarding).toBe(true);
      expect(settings.hasBeenUpsoldRecover).toBe(true);
    });
  });
});
