import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { syncOfferTestIds } from "../../testIds";
import type { SkipLedgerSyncSlotProps } from "../../model/ports";
import { SyncOfferScreen } from "./SyncOffer";
import type { SyncOfferPhase } from "./types";

jest.mock("@shared/analytics-react", () => ({ TrackScreen: () => null }));

// The Lumen stub turns every export into a component, so the theme hook needs its own value.
jest.mock("@ledgerhq/lumen-ui-react", () => {
  const lumen = jest.requireActual("@ledgerhq/lumen-ui-react");
  return new Proxy(lumen, {
    get: (target, name) =>
      name === "useTheme" ? () => ({ colorScheme: "light" }) : Reflect.get(target, name),
  });
});

const copy = {
  deviceOnboarding: {
    checks: { close: "Close", synchronizing: { title: "Synchronizing..." } },
    syncOffer: {
      title: "Sync your wallet",
      description: "Keep your balance and portfolio in sync.",
      learnMore: "Learn more",
      activate: "Activate",
      skip: "Skip for now",
      success: { title: "Sync complete", cta: "Continue" },
    },
  },
};

function renderOffer(phase: SyncOfferPhase = "offer", showGlow = false) {
  const onActivate = jest.fn();
  const onSkip = jest.fn();
  const onQuit = jest.fn();
  const onContinue = jest.fn();
  let skipSlot: SkipLedgerSyncSlotProps | null = null;
  render(
    <I18nTestProvider resources={{ en: { translation: copy } }}>
      <SyncOfferScreen
        onActivate={onActivate}
        onSkip={onSkip}
        onQuit={onQuit}
        onContinue={onContinue}
        phase={phase}
        showGlow={showGlow}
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

  it("offers the Figma wording without a learn more link", () => {
    renderOffer();

    expect(screen.getByText("Sync your wallet")).toBeVisible();
    expect(screen.getByText("Keep your balance and portfolio in sync.")).toBeVisible();
    expect(screen.getByTestId(syncOfferTestIds.activate)).toHaveTextContent("Activate");
    expect(screen.getByTestId(syncOfferTestIds.skip)).toHaveTextContent("Skip for now");
    expect(screen.queryByText("Learn more")).toBeNull();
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
  it("shows the synchronizing title with a close button only", () => {
    const { onQuit } = renderOffer("synchronizing");

    expect(screen.getByText("Synchronizing...")).toBeVisible();
    expect(screen.queryByTestId(syncOfferTestIds.activate)).toBeNull();
    expect(screen.queryByTestId(syncOfferTestIds.skip)).toBeNull();
    expect(screen.queryByTestId(syncOfferTestIds.continue)).toBeNull();
    fireEvent.click(screen.getByTestId(syncOfferTestIds.quit));
    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it("shows the success title and continues from the primary button", () => {
    const { onContinue } = renderOffer("success");

    expect(screen.getByText("Sync complete")).toBeVisible();
    expect(screen.queryByTestId(syncOfferTestIds.activate)).toBeNull();
    fireEvent.click(screen.getByTestId(syncOfferTestIds.continue));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
