import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { TestProviders } from "../../__tests__/TestProviders";
import { englishCopy } from "../../__tests__/englishCopy";
import { createFakePorts } from "../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import { syncOfferTestIds } from "../../testIds";
import { SyncOfferScreen } from "./SyncOffer";

const onboarding = englishCopy.deviceOnboarding;

const ports = createFakePorts();

/** The Lumen test stub gives buttons no role: find an icon button by label, a text button by text. */
function getButton(name: string) {
  const matches = [...screen.queryAllByLabelText(name), ...screen.queryAllByText(name)];
  const button = matches.at(-1);
  if (!button) throw new Error(`No button named "${name}"`);
  return button;
}

function queryButton(name: string) {
  return [...screen.queryAllByLabelText(name), ...screen.queryAllByText(name)].at(-1) ?? null;
}

type Phase = "offer" | "synchronizing" | "success";

function renderSyncOffer(phase: Phase = "offer", showGlow?: boolean) {
  const onActivate = jest.fn();
  const onSkip = jest.fn();
  const onLearnMore = jest.fn();
  const onQuit = jest.fn();
  const onContinue = jest.fn();

  const user = userEvent.setup();

  return {
    ...render(
      <TestProviders resources={{ en: { translation: englishCopy } }}>
        <DeviceOnboardingFlowPortsProvider ports={ports}>
          <SyncOfferScreen
            onActivate={onActivate}
            onSkip={onSkip}
            onLearnMore={onLearnMore}
            onQuit={onQuit}
            onContinue={onContinue}
            phase={phase}
            showGlow={showGlow}
          />
        </DeviceOnboardingFlowPortsProvider>
      </TestProviders>,
    ),
    user,
    onActivate,
    onSkip,
    onLearnMore,
    onQuit,
    onContinue,
  };
}

describe("SyncOfferView", () => {
  it("should activate synchronisation from the primary action", async () => {
    const { user, onActivate, onSkip } = renderSyncOffer();

    expect(screen.getByText(onboarding.syncOffer.title)).toBeVisible();
    expect(
      screen.getByText(
        /Keep your balance and portfolio in sync when switching phones or using a computer\./,
      ),
    ).toBeVisible();

    await user.press(getButton(onboarding.syncOffer.activate));

    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
  });

  it("should open the skip drawer without leaving the offer", async () => {
    const { user, onSkip, onActivate, onQuit } = renderSyncOffer();

    await user.press(getButton(onboarding.syncOffer.skip));

    expect(screen.getByText(onboarding.syncOffer.title)).toBeVisible();
    expect(screen.getByText("Are you sure?")).toBeVisible();
    expect(onSkip).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
    expect(onQuit).not.toHaveBeenCalled();
  });

  it("should confirm the skip from the drawer", async () => {
    const { user, onSkip, onActivate } = renderSyncOffer();

    await user.press(getButton(onboarding.syncOffer.skip));
    await user.press(getButton("Yes skip"));

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("should activate synchronisation from the skip drawer", async () => {
    const { user, onSkip, onActivate } = renderSyncOffer();

    await user.press(getButton(onboarding.syncOffer.skip));
    await user.press(getButton("No, enable sync"));

    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
  });

  it("should close the skip drawer without leaving the offer", async () => {
    const { user, onSkip, onQuit } = renderSyncOffer();

    await user.press(getButton(onboarding.syncOffer.skip));
    await user.press(screen.getByTestId("modal-close-button"));

    expect(screen.queryByText("Are you sure?")).toBeNull();
    expect(onSkip).not.toHaveBeenCalled();
    expect(onQuit).not.toHaveBeenCalled();
  });

  it("should leave from the synchronizing layout", async () => {
    const { user, onQuit, onContinue, onActivate } = renderSyncOffer("synchronizing");

    expect(screen.getByText(onboarding.checks.synchronizing.title)).toBeVisible();
    expect(queryButton(onboarding.syncOffer.success.cta)).toBeNull();
    expect(queryButton(onboarding.syncOffer.activate)).toBeNull();

    await user.press(getButton(onboarding.checks.close));

    expect(onQuit).toHaveBeenCalledTimes(1);
    expect(onContinue).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("should continue or leave from the success layout", async () => {
    const { user, onContinue, onQuit, onActivate, onSkip } = renderSyncOffer("success");

    expect(screen.getByText(onboarding.syncOffer.success.title)).toBeVisible();
    expect(getButton(onboarding.checks.close)).toBeVisible();
    expect(queryButton(onboarding.syncOffer.activate)).toBeNull();
    expect(queryButton(onboarding.syncOffer.skip)).toBeNull();

    await user.press(getButton(onboarding.syncOffer.success.cta));

    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onQuit).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
    expect(onSkip).not.toHaveBeenCalled();

    await user.press(getButton(onboarding.checks.close));

    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it("should open learn more and leave from the header", async () => {
    const { user, onLearnMore, onQuit, onActivate } = renderSyncOffer();

    await user.press(screen.getByRole("link", { name: onboarding.syncOffer.learnMore }));
    await user.press(getButton(onboarding.checks.close));

    expect(onLearnMore).toHaveBeenCalledTimes(1);
    expect(onQuit).toHaveBeenCalledTimes(1);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it.each<Phase>(["offer", "synchronizing", "success"])(
    "should show the top glow on the %s layout when showGlow is true",
    phase => {
      renderSyncOffer(phase, true);

      expect(screen.getByTestId(syncOfferTestIds.glow)).toHaveProp("showTop", true);
    },
  );

  it.each<Phase>(["offer", "synchronizing", "success"])(
    "should not render the top glow on the %s layout when showGlow is false",
    phase => {
      renderSyncOffer(phase, false);

      expect(screen.queryByTestId(syncOfferTestIds.glow)).toBeNull();
    },
  );
});
