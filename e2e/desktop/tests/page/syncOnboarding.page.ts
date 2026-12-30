import { expect, type Locator } from "@playwright/test";
import { step } from "tests/misc/reporters/step";
import { AppPage } from "tests/page/abstractClasses";
import { OnboardingPage } from "tests/page/onboarding.page";
import { PortfolioPage } from "tests/page/portfolio.page";
import type { MockServerDevicePage } from "tests/page/mockServerDevice.page";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import {
  CHARON_STATUS,
  ONBOARDING_STEP,
} from "@ledgerhq/live-e2e-shared/mockServer/onboardingFlags";

/** Resolves with `outcome` once the locator is visible, or "timeout" if it never is. */
async function appeared<T extends string>(locator: Locator, outcome: T) {
  try {
    await locator.waitFor({ state: "visible" });
    return outcome;
  } catch {
    return "timeout" as const;
  }
}

export class SyncOnboardingPage extends AppPage {
  private readonly onboarding = new OnboardingPage(this.page);
  private readonly portfolio = new PortfolioPage(this.page);
  private readonly genuineCheckButton = this.page.getByRole("button", {
    name: /^Check Ledger/i,
  });
  private readonly genuineCheckSuccess = this.page.getByTestId(
    "sync-onboarding-genuine-check-completed",
  );
  private readonly osUpToDate = this.page.getByTestId("sync-onboarding-os-check-completed");
  private readonly continueToSetupButton = this.page.getByRole("button", {
    name: /Continue to setup/i,
  });
  private readonly newSeedStep = this.page.getByTestId("new-seed-step");
  private readonly restoreSeedStep = this.page.getByTestId("restore-seed-step");
  private readonly successStep = this.page.getByTestId("sync-onboarding-success-step");
  private readonly fundNewSeed = this.page.getByTestId("onboarding-fund-new-seed");
  private readonly syncStepCta = this.page.getByTestId("onboarding-sync");
  private readonly syncSkipLink = this.page.getByTestId("onboarding-sync-skip");
  private readonly confirmSkipSyncButton = this.page.getByTestId(
    "onboarding-sync-skip-confirmSkip",
  );
  private readonly maybeLaterButton = this.page.getByTestId("onboarding-fund-new-seed-skip");
  private readonly recoveryKeyStep = this.page.getByTestId("backup-charon-step");
  private readonly restoreChoiceStep = this.page.getByTestId("choice-restore-recover-step");
  private readonly restoreChoiceSources = [
    "choice-restore-recover-srp",
    "choice-restore-recover-charon",
    "choice-restore-recover-subscription",
  ].map(testId => this.page.getByTestId(testId));
  private readonly restoreFromRecoveryKeyStep = this.page.getByTestId("restore-charon-step");
  private readonly seedStepCompleted = this.page.getByText("Secret Recovery Phrase confirmed");
  private readonly installAppsButton = this.page.getByTestId("install-cta-button");
  private readonly restoreAppsPanel = this.page.getByTestId("install-set-of-apps-restore-body");
  private readonly installingText = this.page.getByTestId("installing-text");
  private readonly skipAppsLink = this.page.getByTestId("install-skip-cta-button");
  private readonly completionView = (device: DeviceModelId) =>
    this.page.getByTestId(`${device}-completion-view`);

  @step("Expect the companion to be reached for $0")
  async expectCompanionReached(device: DeviceModelId) {
    await expect(this.page).toHaveURL(new RegExp(`/onboarding/sync/manual/${device}$`));
  }

  @step("Run the genuine check")
  async runGenuineCheck() {
    await this.genuineCheckButton.click();
  }

  @step("Expect the device to be reported genuine")
  async expectDeviceGenuine() {
    await expect(this.genuineCheckSuccess).toBeVisible();
  }

  @step("Expect the OS to be up to date")
  async expectOsUpToDate() {
    await expect(this.osUpToDate).toBeVisible();
  }

  /** Get started and accept analytics, connect the device, then pass its genuine check. */
  @step("Start onboarding $0 from a fresh install")
  async startOnboardingFromFreshInstall(device: DeviceModelId) {
    await this.onboarding.waitForLaunch();
    await this.onboarding.getStarted();
    await this.onboarding.acceptAnalytics();
    await this.portfolio.startConnectDeviceFlow();
    await this.onboarding.selectDevice(device);
    await this.expectCompanionReached(device);
    await this.passGenuineCheck();
  }

  @step("Pass the genuine check")
  async passGenuineCheck() {
    await this.runGenuineCheck();
    await this.expectDeviceGenuine();
    await this.expectOsUpToDate();
  }

  @step("Continue to setup")
  async continueToSetup() {
    await this.continueToSetupButton.click();
  }

  @step("Expect the new-seed path to be shown")
  async expectNewSeedPath() {
    await expect(this.newSeedStep).toBeVisible();
  }

  @step("Expect the restore-seed path to be shown")
  async expectRestoreSeedPath() {
    await expect(this.restoreSeedStep).toBeVisible();
  }

  @step("Set the device up as new")
  async setUpAsNewDevice(mockServer: MockServerDevicePage) {
    await mockServer.pinOnboardingStep({ step: ONBOARDING_STEP.newDevice });
    await this.continueToSetup();
    await this.expectNewSeedPath();
  }

  @step("Restore the device from a seed")
  async restoreFromSeed(mockServer: MockServerDevicePage) {
    await mockServer.pinOnboardingStep({ step: ONBOARDING_STEP.restoreSeed });
    await this.continueToSetup();
    await this.expectRestoreSeedPath();
  }

  /**
   * The device offers the backup once the seed is set, writes it once accepted, then asks for a
   * name for the key.
   */
  @step("Back up the seed on a Ledger Recovery Key")
  async backUpOnRecoveryKey(mockServer: MockServerDevicePage) {
    await mockServer.pinOnboardingStep({
      step: ONBOARDING_STEP.ready,
      onboarded: true,
      charonStatus: CHARON_STATUS.choice,
    });
    await this.expectRecoveryKeyBackupScreen();
    await mockServer.pinOnboardingStep({
      step: ONBOARDING_STEP.ready,
      onboarded: true,
      charonStatus: CHARON_STATUS.running,
    });
    await this.expectRecoveryKeyBackupScreen();
    await mockServer.pinOnboardingStep({
      step: ONBOARDING_STEP.ready,
      onboarded: true,
      charonStatus: CHARON_STATUS.naming,
    });
    await this.expectRecoveryKeyBackupScreen();
    await mockServer.pinOnboardingStep({
      step: ONBOARDING_STEP.ready,
      onboarded: true,
      charonStatus: CHARON_STATUS.ready,
    });
    await this.expectRecoveryKeyBackupComplete();
  }

  /**
   * An already-initialised device keeps the PIN and seed it came with, so the companion
   * advances past the seed step without ever rendering either seed path.
   *
   * Raced against the next step rather than asserted with `toBeHidden`: the seed panels
   * take a moment to render, so a plain hidden check passes vacuously before they would
   * have appeared, and the mock server then auto-advances a fresh device through them
   * within a couple of seconds — making any fixed wait unreliable too.
   */
  @step("Expect no seed step to be forced")
  async expectSeedStepsSkipped() {
    const winner = await Promise.race([
      appeared(this.newSeedStep, "seed"),
      appeared(this.restoreSeedStep, "seed"),
      appeared(this.syncStepCta, "advanced"),
    ]);

    expect(winner, "a seed step was shown for an already-initialised device").toBe("advanced");
  }

  @step("Expect the restore sources to be offered")
  async expectRestoreChoices() {
    await expect(this.restoreChoiceStep).toBeVisible();
    await this.softExpect(async soft => {
      await Promise.all(this.restoreChoiceSources.map(source => soft(source).toBeVisible()));
    });
  }

  @step("Expect the restore to run from the Ledger Recovery Key")
  async expectRestoreFromRecoveryKey() {
    await expect(this.restoreFromRecoveryKeyStep).toBeVisible();
  }

  @step("Expect the Ledger Recovery Key backup screen")
  async expectRecoveryKeyBackupScreen() {
    await expect(this.recoveryKeyStep).toBeVisible();
  }

  @step("Expect the Ledger Recovery Key backup to be complete")
  async expectRecoveryKeyBackupComplete() {
    await expect(this.recoveryKeyStep).toBeHidden();
    await this.softExpect(async soft => {
      await soft(this.seedStepCompleted).toBeVisible();
    });
  }

  @step("Skip the wallet sync step")
  async skipWalletSync() {
    await expect(this.syncSkipLink).toBeInViewport({ ratio: 1 });
    await this.syncSkipLink.click();
    await this.confirmSkipSyncButton.click();
  }

  @step("Expect the device setup to complete")
  async expectSetupComplete() {
    await expect(this.successStep).toBeVisible();
  }

  @step("Expect the end of onboarding")
  async expectOnboardingComplete() {
    await expect(this.fundNewSeed).toBeVisible();
  }

  @step("Decline funding the wallet for now")
  async declineFunding() {
    await this.maybeLaterButton.click();
  }

  /** Offered in place of the funding panel when the device already holds a seed. */
  @step("Expect the app installation step to be offered")
  async expectAppInstallOffered() {
    await expect(this.installAppsButton).toBeVisible();
  }

  @step("Expect the app restore step to be offered")
  async expectAppRestoreOffered() {
    await expect(this.restoreAppsPanel).toBeVisible();
  }

  @step("Install the offered set of apps")
  async installApps() {
    await this.installAppsButton.click();
    await this.installingText.waitFor();
  }

  @step("Decline installing apps for now")
  async declineAppInstall() {
    await this.skipAppsLink.click();
  }

  @step("Expect the completion screen for $0")
  async expectCompletionScreen(device: DeviceModelId) {
    await expect(this.completionView(device)).toBeVisible();
  }
}
