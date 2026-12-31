import React from "react";
import { render, screen, waitFor, within } from "tests/testSetup";
import { t } from "~/renderer/i18n/init";
import { PREVIEW_COPY } from "./copy";
import { PREVIEW_CHECKS } from "./checks";
import { PREVIEW_MACHINE_STATES } from "./machineStates";
import { SetupPreview } from "./SetupPreview";

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

function renderPreview() {
  const onClose = jest.fn();
  const { user } = render(<SetupPreview onClose={onClose} />);
  return { onClose, user };
}

async function finishIntro(user: ReturnType<typeof renderPreview>["user"]) {
  await user.click(screen.getByRole("button", { name: PREVIEW_COPY.introScreen }));
  for (let phrase = 1; phrase <= 3; phrase++)
    await user.click(screen.getByTestId("karaoke-advance"));
  await user.click(screen.getByTestId("device-onboarding-karaoke-action"));
}

function previewStateLabel(value: string) {
  const state = PREVIEW_MACHINE_STATES.find(option => option.value === value);
  if (!state) throw new Error(`No preview state "${value}"`);
  return state.label;
}

function previewCheckLabel(value: string) {
  const check = PREVIEW_CHECKS.find(option => option.value === value);
  if (!check) throw new Error(`No preview check "${value}"`);
  return check.label;
}

describe("SetupPreview", () => {
  it("should show the Recover pitch from the screen selector", async () => {
    const { user } = renderPreview();

    await user.click(screen.getByRole("button", { name: PREVIEW_COPY.recoverScreen }));

    expect(screen.getByTestId("device-onboarding-recover")).toBeVisible();
    expect(screen.getByText(t("deviceOnboarding.karaoke.recover.tooManyBackups"))).toBeVisible();
  });

  it.each([
    [PREVIEW_COPY.successScreen, t("deviceOnboarding.karaoke.success.ready")],
    [PREVIEW_COPY.unseededSuccessScreen, t("deviceOnboarding.karaoke.success.allSet")],
  ])("should show the %s screen, finish and replay it", async (label, phrase) => {
    const { user } = renderPreview();

    await user.click(screen.getByRole("button", { name: label }));

    expect(screen.getByTestId("device-onboarding-success-karaoke")).toBeVisible();
    expect(screen.getByText(phrase)).toBeVisible();

    await user.click(
      screen.getByRole("button", { name: t("deviceOnboarding.karaoke.clickToContinue") }),
    );
    await user.click(
      screen.getByRole("button", { name: t("deviceOnboarding.karaoke.success.cta") }),
    );

    expect(screen.getByTestId("device-onboarding-qa-finish-last-action")).toHaveTextContent(
      PREVIEW_COPY.finishDone,
    );

    await user.click(screen.getByRole("button", { name: PREVIEW_COPY.finishReplay }));

    expect(screen.getByTestId("device-onboarding-success-karaoke")).toBeVisible();
  });

  it("should show the counterfeit warning after the intro, then the Setup screen", async () => {
    const { user } = renderPreview();
    // The warning is for legacy Nanos only: the preview defaults to a Stax.
    await user.click(
      within(screen.getByRole("group", { name: PREVIEW_COPY.model })).getByRole("button", {
        name: "Ledger Nano X",
      }),
    );

    await finishIntro(user);

    expect(screen.getByTestId("counterfeit-warning-dialog")).toBeVisible();
    expect(screen.queryByTestId("device-onboarding-setup-stepper")).toBeNull();

    await user.click(screen.getByTestId("counterfeit-warning-continue-button"));

    expect(screen.getByTestId("device-onboarding-setup-stepper")).toBeVisible();
  });

  it("should go from the intro to the Setup screen with the counterfeit warning off", async () => {
    const { user } = renderPreview();
    await user.click(
      within(screen.getByRole("group", { name: PREVIEW_COPY.counterfeitWarning })).getByRole(
        "button",
        { name: PREVIEW_COPY.off },
      ),
    );

    await finishIntro(user);

    expect(screen.queryByTestId("counterfeit-warning-dialog")).toBeNull();
    expect(screen.getByTestId("device-onboarding-setup-stepper")).toBeVisible();
  });

  it("should show the first of five stages of a Stax", () => {
    renderPreview();

    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent(
      t("deviceOnboarding.setup.checks.title"),
    );
    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent("1/5");
  });

  it("should leave the preview from its Close button and from the screen's close button", async () => {
    const { onClose, user } = renderPreview();

    const preview = screen.getByRole("dialog", { name: PREVIEW_COPY.title });
    const controls = within(preview).getByRole("complementary");

    await user.click(within(controls).getByRole("button", { name: t("common.close") }));
    await user.click(screen.getByTestId("device-onboarding-setup-close"));

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("should restore focus only after unmounting in StrictMode", async () => {
    const onCloseAutoFocus = jest.fn();
    const { unmount, user } = render(
      <SetupPreview onClose={jest.fn()} onCloseAutoFocus={onCloseAutoFocus} />,
      { reactStrictMode: true },
    );

    const preview = screen.getByRole("dialog", { name: PREVIEW_COPY.title });
    await user.click(
      within(preview).getByRole("button", { name: previewStateLabel("deviceSetup.setupChoice") }),
    );
    expect(onCloseAutoFocus).not.toHaveBeenCalled();

    unmount();

    await waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1));
  });

  it("should open the info dialog from the card of a stage", async () => {
    const { user } = renderPreview();

    await user.click(
      screen.getByRole("button", { name: previewStateLabel("deviceSetup.setupChoice") }),
    );
    await user.click(
      screen.getByRole("button", { name: t("deviceOnboarding.setup.info.cards.setupChoice") }),
    );

    expect(
      screen.getByRole("dialog", { name: t("deviceOnboarding.setup.info.setupChoice.title") }),
    ).toBeVisible();
  });

  it("should keep the info dialog closed while another dialog is on top", async () => {
    const { user } = renderPreview();
    await user.click(
      screen.getByRole("button", { name: previewStateLabel("deviceSetup.setupChoice") }),
    );
    await user.click(
      within(screen.getByRole("group", { name: PREVIEW_COPY.dialogOnTop })).getByRole("button", {
        name: PREVIEW_COPY.on,
      }),
    );

    await user.click(
      screen.getByRole("button", { name: t("deviceOnboarding.setup.info.cards.setupChoice") }),
    );

    expect(
      screen.queryByRole("dialog", { name: t("deviceOnboarding.setup.info.setupChoice.title") }),
    ).toBeNull();
  });

  it("should give the focus back to the info card when its dialog closes", async () => {
    const { user } = renderPreview();
    await user.click(
      screen.getByRole("button", { name: previewStateLabel("deviceSetup.setupChoice") }),
    );
    const card = screen.getByRole("button", {
      name: t("deviceOnboarding.setup.info.cards.setupChoice"),
    });
    await user.click(card);

    const infoDialog = screen.getByRole("dialog", {
      name: t("deviceOnboarding.setup.info.setupChoice.title"),
    });
    await user.click(within(infoDialog).getByRole("button", { name: t("common.close") }));

    await waitFor(() => expect(card).toHaveFocus());
  });

  it("should dismiss the info dialog before the preview when pressing Escape", async () => {
    const { onClose, user } = renderPreview();
    await user.click(
      screen.getByRole("button", { name: previewStateLabel("deviceSetup.setupChoice") }),
    );
    await user.click(
      screen.getByRole("button", { name: t("deviceOnboarding.setup.info.cards.setupChoice") }),
    );

    await user.keyboard("{Escape}");

    expect(
      screen.queryByRole("dialog", { name: t("deviceOnboarding.setup.info.setupChoice.title") }),
    ).toBeNull();
    expect(screen.getByRole("dialog", { name: PREVIEW_COPY.title })).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should open the error dialog of a genuine check state and retry from it", async () => {
    const { user } = renderPreview();

    await user.click(screen.getByRole("button", { name: previewCheckLabel("unknown") }));
    const dialog = screen.getByTestId("device-onboarding-setup-unknown-sheet");
    expect(
      within(dialog).getByText(t("earlySecurityCheck.genuineCheckErrorDrawer.title")),
    ).toBeVisible();

    await user.click(
      within(dialog).getByText(t("earlySecurityCheck.genuineCheckErrorDrawer.retryCta")),
    );

    expect(screen.queryByTestId("device-onboarding-setup-unknown-sheet")).toBeNull();
    expect(screen.getByTestId("device-onboarding-setup-stage-loading")).toBeVisible();
  });

  it.each([
    [t("deviceOnboarding.karaoke.recover.sheet.start"), PREVIEW_COPY.recoverOpen],
    [t("deviceOnboarding.karaoke.recover.sheet.remindLater"), PREVIEW_COPY.recoverRemindLater],
  ])("should react to %s from the Recover detail dialog", async (label, expected) => {
    const { user } = renderPreview();
    await user.click(screen.getByRole("button", { name: PREVIEW_COPY.recoverScreen }));
    for (let phrase = 0; phrase < 3; phrase++) {
      await user.click(
        screen.getByRole("button", { name: t("deviceOnboarding.karaoke.clickToContinue") }),
      );
    }
    await user.click(
      screen.getByRole("button", { name: t("deviceOnboarding.karaoke.recover.protect") }),
    );

    await user.click(screen.getByRole("button", { name: label }));

    expect(screen.getByTestId("device-onboarding-qa-recover-last-action")).toHaveTextContent(
      expected,
    );
  });
});

describe("SetupPreview Ledger Sync offer screen", () => {
  const syncCopy = {
    skipDialogTitle: t("deviceOnboarding.skipLedgerSync.title"),
    goBack: t("deviceOnboarding.skipLedgerSync.goBack"),
    enableSync: t("deviceOnboarding.skipLedgerSync.enableSync"),
  };

  async function openSyncOffer() {
    const rendered = renderPreview();
    await rendered.user.click(screen.getByRole("button", { name: PREVIEW_COPY.syncOfferScreen }));
    return rendered;
  }

  const lastAction = () => screen.getByTestId("device-onboarding-qa-sync-last-action");

  it("should offer No, enable sync in the skip dialog of an unseeded device and activate", async () => {
    const { user } = await openSyncOffer();

    await user.click(screen.getByTestId("device-onboarding-sync-offer-skip"));
    expect(screen.getByText(syncCopy.skipDialogTitle)).toBeVisible();
    expect(screen.getByText(syncCopy.enableSync)).toBeVisible();
    expect(screen.queryByText(syncCopy.goBack)).toBeNull();

    await user.click(screen.getByText(syncCopy.enableSync));

    expect(lastAction()).toHaveTextContent(`${PREVIEW_COPY.lastAction}: activate`);
    expect(
      screen.getByRole("button", { name: PREVIEW_COPY.syncPhaseSynchronizing, pressed: true }),
    ).toBeVisible();
  });

  it("should keep No, go back in the skip dialog of a seeded device", async () => {
    const { user } = await openSyncOffer();
    await user.click(screen.getByRole("button", { name: PREVIEW_COPY.syncDeviceSeeded }));

    await user.click(screen.getByTestId("device-onboarding-sync-offer-skip"));

    expect(screen.getByText(syncCopy.goBack)).toBeVisible();
    expect(screen.queryByText(syncCopy.enableSync)).toBeNull();
  });

  it("should report the close button of the offer", async () => {
    const { user } = await openSyncOffer();

    await user.click(screen.getByTestId("device-onboarding-sync-offer-quit"));

    expect(lastAction()).toHaveTextContent(`${PREVIEW_COPY.lastAction}: quit`);
  });
});

describe("SetupPreview Recover restore", () => {
  it.each([
    ["device-onboarding-recover-restore-close", PREVIEW_COPY.restoreClose],
    ["device-onboarding-recover-restore-continue", PREVIEW_COPY.restoreContinue],
  ])("should react to %s", async (testId, expected) => {
    const { user } = renderPreview();
    await user.click(screen.getByRole("button", { name: PREVIEW_COPY.restoreScreen }));

    await user.click(screen.getByTestId(testId));

    expect(screen.getByTestId("device-onboarding-qa-recover-last-action")).toHaveTextContent(
      expected,
    );
  });
});
