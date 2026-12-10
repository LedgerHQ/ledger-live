import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { I18nTestProvider } from "@shared/i18n/testing";
import { TrackScreen } from "@shared/analytics-react";
import { trackPage } from "@shared/analytics";
import { seededProps } from "@features/platform-device-onboarding-analytics";
import { syncOfferTestIds } from "../../testIds";
import type { SkipLedgerSyncSlotProps } from "../../model/ports";
import { SyncOfferScreen } from "./SyncOffer";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

jest.mock("@ledgerhq/lumen-ui-react", () => {
  const lumen = jest.requireActual("@ledgerhq/lumen-ui-react");
  return new Proxy(lumen, {
    get: (target, name) =>
      name === "useTheme" ? () => ({ colorScheme: "light" }) : Reflect.get(target, name),
  });
});

const confirmationPage = "Drawer : Skip Ledger sync confirmation";

function renderSkipConfirmation({ isOpen, onClose, onSkip }: SkipLedgerSyncSlotProps) {
  if (!isOpen) return null;
  return (
    <>
      <TrackScreen category={confirmationPage} />
      <button data-testid="dismiss" onClick={onClose}>
        Go back
      </button>
      <button data-testid="confirm" onClick={onSkip}>
        Skip
      </button>
    </>
  );
}

function renderOffer() {
  render(
    <I18nTestProvider resources={{ en: { translation: {} } }}>
      <SyncOfferScreen
        onActivate={jest.fn()}
        onSkip={jest.fn()}
        onQuit={jest.fn()}
        onContinue={jest.fn()}
        phase="offer"
        funnelProps={seededProps(DeviceModelId.STAX)}
        renderSkipLedgerSync={renderSkipConfirmation}
      />
    </I18nTestProvider>,
  );
}

const pagesSent = () => jest.mocked(trackPage).mock.calls.map(([page]) => page.category);

describe("SyncOfferScreen page tracking (web)", () => {
  beforeEach(() => jest.mocked(trackPage).mockClear());

  it("sends the offer page again once the skip confirmation is dismissed", () => {
    renderOffer();
    fireEvent.click(screen.getByTestId(syncOfferTestIds.skip));
    fireEvent.click(screen.getByTestId("dismiss"));

    expect(pagesSent()).toEqual(["Ledger Sync", confirmationPage, "Ledger Sync"]);
  });

  it("does not send the offer page again when the user skips", () => {
    renderOffer();
    fireEvent.click(screen.getByTestId(syncOfferTestIds.skip));
    fireEvent.click(screen.getByTestId("confirm"));

    expect(pagesSent()).toEqual(["Ledger Sync", confirmationPage, "Ledger Sync Refused"]);
  });
});
