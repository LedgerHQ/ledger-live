import { expect, type Page } from "@playwright/test";
import { step } from "tests/misc/reporters/step";
import { MockServerSessionHandle } from "@ledgerhq/live-e2e-shared/mockServer/session";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { ONBOARDING_STEP } from "@ledgerhq/live-e2e-shared/mockServer/onboardingFlags";

const sorted = (appNames: string[]) => [...appNames].sort();

const DASHBOARD_RENAME_APDU_PREFIX = "e02e";
const EDIT_CONTACT_NAME_STRUCT = "2e";
const HMAC_NAME_HEX = "11".repeat(32);
const SUCCESS_STATUS_WORD = "9000";

const CUSTOM_IMAGE_REMOVE_APDU_PREFIX = "e063";

type OpenAppInExecutorOptions = {
  isIntentReady: () => Promise<boolean>;
  timeout?: number;
};

export class MockServerDevicePage extends MockServerSessionHandle {
  @step("Expect the device to report the language $0")
  async expectDeviceLanguage(language: string, timeout = TIMEOUT.medium) {
    await expect.poll(() => this.deviceLanguage(), { timeout }).toBe(language);
  }

  @step("Expect the device to report the apps $0 installed")
  async expectInstalledApps(appNames: string[], timeout = TIMEOUT.medium) {
    await expect
      .poll(async () => sorted(await this.installedApps()), { timeout })
      .toEqual(sorted(appNames));
  }

  @step("Expect the device to report the name $0")
  async expectDeviceName(name: string, timeout = TIMEOUT.medium) {
    await expect.poll(() => this.deviceName(), { timeout }).toBe(name);
  }

  @step("Move the device to the onboarding step $0")
  async moveToOnboardingStep(step: keyof typeof ONBOARDING_STEP, onboarded = false) {
    await this.pinOnboardingStep({ step: ONBOARDING_STEP[step], onboarded });
  }

  @step("Expect the device to be running the $0 app")
  async expectRunningApp(appName: string, timeout = TIMEOUT.medium) {
    await expect.poll(() => this.runningApp(), { timeout }).toBe(appName);
  }

  @step("Mock the dashboard contact rename")
  async mockDashboardRename() {
    await this.pinApduResponse({
      prefix: DASHBOARD_RENAME_APDU_PREFIX,
      response: `${EDIT_CONTACT_NAME_STRUCT}${HMAC_NAME_HEX}${SUCCESS_STATUS_WORD}`,
    });
  }

  /** The mock server does not store a loaded lock screen, so the removal is pinned to succeed. */
  @step("Mock the custom lock screen removal")
  async mockCustomLockScreenRemoval() {
    await this.pinApduResponse({
      prefix: CUSTOM_IMAGE_REMOVE_APDU_PREFIX,
      response: SUCCESS_STATUS_WORD,
    });
  }

  @step("Confirm the open device prompt")
  async confirmDeviceIntent(page: Page) {
    const dialog = page.getByTestId("device-intent-executor-dialog");
    await expect(dialog).toBeVisible();
    await this.approvePromptsUntil(() => dialog.isHidden());
    await this.dismissCompletionStatus();
  }

  @step("Connect the device and open the app in the executor")
  async openAppInExecutor(options: OpenAppInExecutorOptions) {
    const { isIntentReady, timeout = TIMEOUT.xxxlarge } = options;
    await this.approvePromptsUntil(isIntentReady, timeout);
  }
}
