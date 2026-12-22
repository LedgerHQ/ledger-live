import React from "react";
import { render, screen } from "tests/testSetup";
import type { SkipLedgerSyncSlotProps } from "@features/flow-device-onboarding/web";
import { TrackScreen } from "@shared/analytics-react";
import { renderSkipLedgerSync, skipLedgerSyncDialogTestIds } from ".";
import { t } from "~/renderer/i18n/init";

jest.mock("@shared/analytics-react", () => ({ TrackScreen: jest.fn(() => null) }));

function renderDialog(overrides: Partial<SkipLedgerSyncSlotProps> = {}) {
  const props: SkipLedgerSyncSlotProps = {
    isOpen: true,
    onClose: jest.fn(),
    onClosePressed: jest.fn(),
    onGoBackPressed: jest.fn(),
    onActivate: jest.fn(),
    onSkip: jest.fn(),
    ...overrides,
  };
  const { user } = render(<>{renderSkipLedgerSync(props)}</>);
  return { ...props, user };
}

const copy = {
  title: t("deviceOnboarding.skipLedgerSync.title"),
  confirm: t("deviceOnboarding.skipLedgerSync.confirm"),
  goBack: t("deviceOnboarding.skipLedgerSync.goBack"),
  enableSync: t("deviceOnboarding.skipLedgerSync.enableSync"),
};

describe("SkipLedgerSyncDialog", () => {
  it("should ask for confirmation while it is open", () => {
    renderDialog();

    expect(screen.getByText(copy.title)).toBeVisible();
    expect(screen.getByTestId(skipLedgerSyncDialogTestIds.confirm)).toHaveTextContent(copy.confirm);
    expect(screen.getByTestId(skipLedgerSyncDialogTestIds.goBack)).toHaveTextContent(copy.goBack);
  });

  it("should show nothing while it is closed", () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByTestId(skipLedgerSyncDialogTestIds.dialog)).toBeNull();
  });

  it("should only skip when the user confirms", async () => {
    const { onSkip, onClose, onActivate, user } = renderDialog();

    await user.click(screen.getByTestId(skipLedgerSyncDialogTestIds.confirm));

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("should close without skipping or activating when the user goes back", async () => {
    const { onSkip, onClose, onActivate, onGoBackPressed, user } = renderDialog();

    await user.click(screen.getByTestId(skipLedgerSyncDialogTestIds.goBack));

    expect(onGoBackPressed).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("should report a user close, then close, from the header X", async () => {
    const { onClose, onClosePressed, onSkip, onActivate, user } = renderDialog();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClosePressed).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("should send its page with the funnel tracking props while it is open", () => {
    renderDialog({ trackingProps: { sourceFlow: "onboarding", deviceType: "stax" } });

    expect(TrackScreen).toHaveBeenCalledWith(
      {
        category: "Drawer : Skip Ledger sync confirmation",
        sourceFlow: "onboarding",
        deviceType: "stax",
      },
      undefined,
    );
  });

  it("should send no page outside a tracked funnel or while closed", () => {
    jest.mocked(TrackScreen).mockClear();

    renderDialog();
    renderDialog({ isOpen: false, trackingProps: { sourceFlow: "onboarding" } });

    expect(TrackScreen).not.toHaveBeenCalled();
  });

  it("should offer to enable sync instead of going back for an unseeded device", async () => {
    const { onActivate, onClose, onSkip, user } = renderDialog({ declineAction: "enableSync" });
    expect(screen.getByTestId(skipLedgerSyncDialogTestIds.goBack)).toHaveTextContent(
      copy.enableSync,
    );

    await user.click(screen.getByTestId(skipLedgerSyncDialogTestIds.goBack));

    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(onSkip).not.toHaveBeenCalled();
  });
});
