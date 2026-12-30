import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import type { FunnelProps } from "@features/platform-device-onboarding-analytics";
import { I18nTestProvider } from "@shared/i18n/testing";
import { syncOfferTestIds } from "../../testIds";
import type { SkipLedgerSyncSlotProps } from "../../model/ports";
import { SyncOfferScreen } from "./SyncOffer";
import type { SyncOfferPhase } from "./types";
import { englishCopy } from "../../__tests__/englishCopy";

const onboarding = englishCopy.deviceOnboarding;

jest.mock("@shared/analytics-react", () => ({ TrackScreen: () => null }));

// The Lumen stub turns every export into a component, so the theme hook needs its own value.
jest.mock("@ledgerhq/lumen-ui-react", () => {
  const lumen = jest.requireActual("@ledgerhq/lumen-ui-react");
  return new Proxy(lumen, {
    get: (target, name) =>
      name === "useTheme" ? () => ({ colorScheme: "light" }) : Reflect.get(target, name),
  });
});

function renderOffer(
  phase: SyncOfferPhase = "offer",
  showGlow = false,
  funnelProps?: FunnelProps,
  isUnseeded?: boolean,
) {
  const onActivate = jest.fn();
  const onSkip = jest.fn();
  const onQuit = jest.fn();
  const onContinue = jest.fn();
  let skipSlot: SkipLedgerSyncSlotProps | null = null;
  render(
    <I18nTestProvider resources={{ en: { translation: englishCopy } }}>
      <SyncOfferScreen
        onActivate={onActivate}
        onSkip={onSkip}
        onQuit={onQuit}
        onContinue={onContinue}
        phase={phase}
        showGlow={showGlow}
        funnelProps={funnelProps}
        isUnseeded={isUnseeded}
        renderSkipLedgerSync={props => {
          skipSlot = props;
          return null;
        }}
      />
    </I18nTestProvider>,
  );
  return { onActivate, onSkip, onQuit, onContinue, getSkipSlot: () => skipSlot };
}

describe("SyncOfferScreen (web)", () => {
  it.each<SyncOfferPhase>(["offer", "synchronizing", "success"])(
    "shows the top glow in the %s phase for an unseeded device",
    phase => {
      renderOffer(phase, true);

      expect(screen.getByTestId(syncOfferTestIds.glow)).toBeInTheDocument();
    },
  );

  it.each<SyncOfferPhase>(["offer", "synchronizing", "success"])(
    "shows no glow in the %s phase for a seeded device",
    phase => {
      renderOffer(phase);

      expect(screen.queryByTestId(syncOfferTestIds.glow)).toBeNull();
    },
  );

  it("fades in the screen unless motion is reduced", () => {
    renderOffer();

    expect(screen.getByTestId(syncOfferTestIds.screen).parentElement).toHaveClass(
      "motion-safe:[animation:fade-in_150ms_ease-out]",
    );
  });

  it("offers the Figma wording without a learn more link", () => {
    renderOffer();

    expect(screen.getByText(onboarding.syncOffer.title)).toBeVisible();
    expect(screen.getByText(onboarding.syncOffer.description)).toBeVisible();
    expect(screen.getByTestId(syncOfferTestIds.activate)).toHaveTextContent(
      onboarding.syncOffer.activate,
    );
    expect(screen.getByTestId(syncOfferTestIds.skip)).toHaveTextContent(onboarding.syncOffer.skip);
    expect(screen.queryByText(onboarding.syncOffer.learnMore)).toBeNull();
    expect(screen.queryByTestId(syncOfferTestIds.glow)).toBeNull();
  });

  it("activates from the primary button", () => {
    const { onActivate } = renderOffer();

    fireEvent.click(screen.getByTestId(syncOfferTestIds.activate));

    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("quits from the close button", () => {
    const { onQuit } = renderOffer();

    fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));

    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it("opens the skip confirmation without skipping or activating", () => {
    const { onActivate, onSkip, getSkipSlot } = renderOffer();
    expect(getSkipSlot()?.isOpen).toBe(false);

    fireEvent.click(screen.getByTestId(syncOfferTestIds.skip));

    expect(getSkipSlot()?.isOpen).toBe(true);
    expect(onSkip).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
  });
  it.each<[string, boolean, string]>([
    ["an unseeded", true, "enableSync"],
    ["a seeded", false, "goBack"],
  ])("sets the skip dialog decline action for %s device", (_, isUnseeded, declineAction) => {
    const { getSkipSlot } = renderOffer("offer", false, undefined, isUnseeded);

    expect(getSkipSlot()?.declineAction).toBe(declineAction);
  });

  it("keeps going back as the decline action by default", () => {
    const { getSkipSlot } = renderOffer();

    expect(getSkipSlot()?.declineAction).toBe("goBack");
  });

  it("shows the synchronizing title with a close button only", () => {
    const { onQuit } = renderOffer("synchronizing");

    expect(screen.getByText(onboarding.checks.synchronizing.title)).toBeVisible();
    expect(screen.queryByTestId(syncOfferTestIds.activate)).toBeNull();
    expect(screen.queryByTestId(syncOfferTestIds.skip)).toBeNull();
    expect(screen.queryByTestId(syncOfferTestIds.continue)).toBeNull();
    fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));
    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it("shows the success title and continues from the primary button", () => {
    const { onContinue } = renderOffer("success");

    expect(screen.getByText(onboarding.syncOffer.success.title)).toBeVisible();
    expect(screen.queryByTestId(syncOfferTestIds.activate)).toBeNull();
    fireEvent.click(screen.getByTestId(syncOfferTestIds.continue));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
