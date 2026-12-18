import { expect } from "@playwright/test";
import {
  quitConfirmationTestIds,
  recoverNewSeedTestIds,
  recoverRestoreTestIds,
  setupTestIds,
  syncOfferTestIds,
  unseededIntroKaraokeTestIds,
  unseededSuccessKaraokeTestIds,
} from "@features/flow-device-onboarding/testing";
import { step } from "tests/misc/reporters/step";
import { AppPage } from "tests/page/abstractClasses";
import { OnboardingPage } from "tests/page/onboarding.page";
import { PortfolioPage } from "tests/page/portfolio.page";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

/** The screens of the unseeded device funnel. */
export class DeviceOnboardingFunnelPage extends AppPage {
  private readonly onboarding = new OnboardingPage(this.page);
  private readonly portfolio = new PortfolioPage(this.page);
  private readonly introScreen = this.page.getByTestId(unseededIntroKaraokeTestIds.screen);
  private readonly introAction = this.page.getByTestId(unseededIntroKaraokeTestIds.action);
  private readonly introClose = this.page.getByTestId(unseededIntroKaraokeTestIds.close);
  private readonly setupScreen = this.page.getByTestId(setupTestIds.screen);
  private readonly setupStart = this.page.getByTestId(setupTestIds.start);
  private readonly recoverScreen = this.page.getByTestId(recoverNewSeedTestIds.screen);
  private readonly recoverSkip = this.page.getByTestId(recoverNewSeedTestIds.skip);
  private readonly recoverProtect = this.page.getByTestId(recoverNewSeedTestIds.protect);
  private readonly recoverDetailDialog = this.page.getByTestId(recoverNewSeedTestIds.sheet);
  private readonly recoverDetailRemind = this.page.getByTestId(recoverNewSeedTestIds.sheetRemind);
  private readonly recoverRestoreScreen = this.page.getByTestId(recoverRestoreTestIds.screen);
  private readonly recoverRestoreClose = this.page.getByTestId(recoverRestoreTestIds.close);
  private readonly recoverRestoreContinue = this.page.getByTestId(recoverRestoreTestIds.continue);
  private readonly syncOfferScreen = this.page.getByTestId(syncOfferTestIds.screen);
  private readonly syncOfferSkip = this.page.getByTestId(syncOfferTestIds.skip);
  private readonly syncOfferQuit = this.page.getByTestId(syncOfferTestIds.quit);
  private readonly skipSyncDialog = this.page.getByTestId(
    "device-onboarding-skip-ledger-sync-dialog",
  );
  private readonly skipSyncConfirm = this.page.getByTestId(
    "device-onboarding-skip-ledger-sync-confirm",
  );
  private readonly skipSyncGoBack = this.page.getByTestId(
    "device-onboarding-skip-ledger-sync-go-back",
  );
  private readonly successScreen = this.page.getByTestId(unseededSuccessKaraokeTestIds.screen);
  private readonly successAction = this.page.getByTestId(unseededSuccessKaraokeTestIds.action);
  private readonly quitConfirmation = this.page.getByTestId(quitConfirmationTestIds.sheet);
  private readonly quitContinue = this.page.getByTestId(quitConfirmationTestIds.continue);
  private readonly quitLeave = this.page.getByTestId(quitConfirmationTestIds.leave);
  private readonly counterfeitDialog = this.page.getByTestId("counterfeit-warning-dialog");
  private readonly counterfeitContinue = this.page.getByTestId(
    "counterfeit-warning-continue-button",
  );

  @step("Open the funnel with $0 from a fresh install")
  async startFromFreshInstall(device: DeviceModelId) {
    await this.onboarding.waitForLaunch();
    await this.onboarding.getStarted();
    await this.onboarding.acceptAnalytics();
    await this.portfolio.startConnectDeviceFlow();
    await this.onboarding.selectDevice(device);
    await this.expectIntro();
  }

  @step("Expect the intro")
  async expectIntro() {
    await expect(this.introScreen).toBeVisible({ timeout: TIMEOUT.xlarge });
  }

  @step("Continue from the intro")
  async continueFromIntro() {
    await this.introAction.click();
  }

  @step("Close the intro")
  async closeIntro() {
    await this.introClose.click();
  }

  @step("Expect the counterfeit warning")
  async expectCounterfeitWarning() {
    await expect(this.counterfeitDialog).toBeVisible();
  }

  @step("Acknowledge the counterfeit warning")
  async acknowledgeCounterfeitWarning() {
    await this.counterfeitContinue.click();
    await expect(this.counterfeitDialog).toBeHidden();
  }

  @step("Expect the Setup screen")
  async expectSetup() {
    await expect(this.setupScreen).toBeVisible({ timeout: TIMEOUT.xlarge });
  }

  @step("Start the Setup")
  async startSetup() {
    await this.setupStart.click();
  }

  @step("Expect the Recover pitch")
  async expectRecoverPitch() {
    await expect(this.recoverScreen).toBeVisible({ timeout: TIMEOUT.xlarge });
  }

  @step("Skip the Recover pitch")
  async skipRecoverPitch() {
    await this.recoverSkip.click();
  }

  @step("Open the Recover detail dialog")
  async openRecoverDetails() {
    await this.recoverProtect.click();
    await expect(this.recoverDetailDialog).toBeVisible();
  }

  @step("Remind me later from the Recover detail dialog")
  async remindMeLaterFromRecoverDetails() {
    await this.recoverDetailRemind.click();
  }

  @step("Expect the Recover restore screen")
  async expectRecoverRestore() {
    await expect(this.recoverRestoreScreen).toBeVisible({ timeout: TIMEOUT.xlarge });
  }

  @step("Close the Recover restore screen")
  async closeRecoverRestore() {
    await this.recoverRestoreClose.click();
  }

  @step("Restore with the words from the Recover restore screen")
  async continueRecoverRestore() {
    await this.recoverRestoreContinue.click();
  }

  @step("Expect the Ledger Sync offer")
  async expectLedgerSyncOffer() {
    await expect(this.syncOfferScreen).toBeVisible({ timeout: TIMEOUT.xlarge });
  }

  @step("Skip the Ledger Sync offer")
  async skipLedgerSyncOffer() {
    await this.syncOfferSkip.click();
    await expect(this.skipSyncDialog).toBeVisible();
  }

  @step("Confirm skipping Ledger Sync")
  async confirmSkipLedgerSync() {
    await this.skipSyncConfirm.click();
  }

  @step("Go back from the Ledger Sync skip dialog")
  async goBackFromSkipLedgerSync() {
    await this.skipSyncGoBack.click();
    await expect(this.skipSyncDialog).toBeHidden();
  }

  @step("Close the Ledger Sync offer")
  async closeLedgerSyncOffer() {
    await this.syncOfferQuit.click();
  }

  @step("Expect the success screen")
  async expectSuccess() {
    await expect(this.successScreen).toBeVisible({ timeout: TIMEOUT.xlarge });
  }

  @step("Explore now from the success screen")
  async exploreNow() {
    await expect(this.successAction).toBeVisible({ timeout: TIMEOUT.xlarge });
    await this.successAction.click();
  }

  @step("Expect the quit confirmation for $0")
  async expectQuitConfirmation(stepName: string) {
    await expect(this.quitConfirmation).toBeVisible();
    await expect(this.quitConfirmation).toContainText(stepName);
  }

  @step("Continue the setup from the quit confirmation")
  async continueFromQuitConfirmation() {
    await this.quitContinue.click();
    await expect(this.quitConfirmation).toBeHidden();
  }

  @step("Leave without saving from the quit confirmation")
  async leaveFromQuitConfirmation() {
    await this.quitLeave.click();
  }
}
