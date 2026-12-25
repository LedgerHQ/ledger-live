import { expect } from "@playwright/test";
import {
  recoverNewSeedTestIds,
  recoverRestoreTestIds,
  setupTestIds,
  stageDescriptionTestId,
  stageTitleTestId,
  syncOfferTestIds,
  unseededIntroKaraokeTestIds,
  unseededSuccessKaraokeTestIds,
} from "@features/flow-device-onboarding/testing";
import { step } from "tests/misc/reporters/step";
import { AppPage } from "tests/page/abstractClasses";
import { OnboardingPage } from "tests/page/onboarding.page";
import type { MockServerDevicePage } from "tests/page/mockServerDevice.page";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

/** The screens of the unseeded device funnel. */
export class DeviceOnboardingFunnelPage extends AppPage {
  private readonly onboarding = new OnboardingPage(this.page);
  private readonly introScreen = this.page.getByTestId(unseededIntroKaraokeTestIds.screen);
  private readonly introAction = this.page.getByTestId(unseededIntroKaraokeTestIds.action);
  private readonly introClose = this.page.getByTestId(unseededIntroKaraokeTestIds.close);
  private readonly setupScreen = this.page.getByTestId(setupTestIds.screen);
  private readonly recoverScreen = this.page.getByTestId(recoverNewSeedTestIds.screen);
  private readonly recoverSkip = this.page.getByTestId(recoverNewSeedTestIds.skip);
  private readonly recoverProtect = this.page.getByTestId(recoverNewSeedTestIds.protect);
  private readonly recoverDetailDialog = this.page.getByTestId(recoverNewSeedTestIds.sheet);
  private readonly recoverDetailRemind = this.page.getByTestId(recoverNewSeedTestIds.sheetRemind);
  private readonly recoverRestoreScreen = this.page.getByTestId(recoverRestoreTestIds.screen);
  private readonly recoverRestoreClose = this.page.getByTestId(recoverRestoreTestIds.close);
  private readonly syncOfferScreen = this.page.getByTestId(syncOfferTestIds.screen);
  private readonly syncOfferSkip = this.page.getByTestId(syncOfferTestIds.skip);
  private readonly syncOfferQuit = this.page.getByTestId(syncOfferTestIds.quit);
  private readonly skipSyncDialog = this.page.getByTestId(
    "device-onboarding-skip-ledger-sync-dialog",
  );
  private readonly skipSyncConfirm = this.page.getByTestId(
    "device-onboarding-skip-ledger-sync-confirm",
  );
  private readonly successAction = this.page.getByTestId(unseededSuccessKaraokeTestIds.action);
  private readonly counterfeitDialog = this.page.getByTestId("counterfeit-warning-dialog");

  @step("Open the funnel from a fresh install")
  async startFromFreshInstall() {
    await this.onboarding.waitForLaunch();
    await this.onboarding.getStarted();
    await this.onboarding.acceptAnalytics();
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
    await this.onboarding.continuePastCounterfeitWarning();
    await expect(this.counterfeitDialog).toBeHidden();
  }

  @step("Expect the Setup screen")
  async expectSetup() {
    await expect(this.setupScreen).toBeVisible({ timeout: TIMEOUT.xlarge });
  }

  @step("Expect the Setup stage $0")
  async expectSetupStage(kind: Parameters<typeof stageTitleTestId>[0]) {
    await expect(this.page.getByTestId(stageTitleTestId(kind))).toBeVisible({
      timeout: TIMEOUT.xlarge,
    });
  }

  @step("Expect the Setup stage $0 to describe $1")
  async expectSetupStageDescription(
    kind: Parameters<typeof stageDescriptionTestId>[0],
    detail: Parameters<typeof stageDescriptionTestId>[1],
  ) {
    await expect(this.page.getByTestId(stageDescriptionTestId(kind, detail))).toBeVisible({
      timeout: TIMEOUT.xlarge,
    });
  }

  /** The app polls the device once a second, so each step is pinned once the app shows the previous one. The first stage shown also means the checks are done. */
  @step("Set the device up as new")
  async setUpAsNewSeed(mockServer: MockServerDevicePage) {
    await mockServer.moveToOnboardingStep("pin");
    await this.expectSetupStage("pin");
    await mockServer.moveToOnboardingStep("setupChoice");
    await this.expectSetupStage("setupChoice");
    await mockServer.moveToOnboardingStep("newDevice");
    await this.expectSetupStage("security");
    await mockServer.moveToOnboardingStep("ready", true);
  }

  @step("Restore the device from a Secret Recovery Phrase")
  async restoreFromSeed(mockServer: MockServerDevicePage) {
    await mockServer.moveToOnboardingStep("setupChoice");
    await this.expectSetupStage("setupChoice");
    await mockServer.moveToOnboardingStep("setupChoiceRestore");
    await this.expectSetupStage("restore");
    await this.enterRecoveryPhrase(mockServer);
  }

  @step("Close the Recover restore screen, then restore from a Secret Recovery Phrase")
  async restoreFromSeedAfterClosingRecover(mockServer: MockServerDevicePage) {
    await mockServer.moveToOnboardingStep("setupChoice");
    await this.expectSetupStage("setupChoice");
    await mockServer.moveToOnboardingStep("recoverRestore");
    await this.expectRecoverRestore();
    await this.closeRecoverRestore();
    await this.expectSetupStage("restore");
    await this.enterRecoveryPhrase(mockServer);
  }

  private async enterRecoveryPhrase(mockServer: MockServerDevicePage) {
    await mockServer.moveToOnboardingStep("restoreSeed");
    await this.expectSetupStageDescription("restore", "recoveryPhrase");
    await mockServer.moveToOnboardingStep("ready", true);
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
    await expect(this.recoverRestoreScreen).toBeHidden();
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

  @step("Close the Ledger Sync offer")
  async closeLedgerSyncOffer() {
    await this.syncOfferQuit.click();
  }

  @step("Explore now from the success screen")
  async exploreNow() {
    await expect(this.successAction).toBeVisible({ timeout: TIMEOUT.xlarge });
    await this.successAction.click();
  }
}
