import { expect } from "@playwright/test";
import { step } from "tests/misc/reporters/step";
import { Drawer } from "tests/component/drawer.component";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

export class SwapConfirmationDrawer extends Drawer {
  private readonly exchangeError = this.page.locator("#error-CompleteExchangeError span").first();
  private readonly swapCompletedMessage = this.page.getByTestId("swap-completed-message");
  private readonly swapCompletedDescription = this.page.getByTestId("swap-completed-description");
  private readonly deviceActionError = this.page.getByTestId("error-description-deviceAction");
  private readonly providerTerms = this.page.getByTestId("swap-drawer-footer-terms");
  private readonly shareYourFeedbackLink = this.page.getByTestId("share-your-feedback-link");
  private readonly deviceIntentDialog = this.page.getByTestId("device-intent-executor-dialog");
  private readonly confirmPrompt = this.deviceIntentDialog.getByTestId(
    "wallet-api-exchange-confirm-prompt",
  );
  private readonly resultDialog = this.page.getByRole("dialog").filter({
    has: this.swapCompletedMessage,
  });
  private readonly resultCloseButton = this.resultDialog.getByRole("button", { name: "Close" });

  @step("Verify Swap confirmation and terms in the legacy drawer")
  async verifyLegacyConfirmation() {
    await expect(this.content.locator(this.providerTerms)).toBeVisible({
      timeout: TIMEOUT.xxxlarge,
    });
    await expect(this.deviceIntentDialog).toBeHidden();
  }

  @step("Verify Swap confirmation and terms in the device intent dialog")
  async verifyDeviceIntentConfirmation() {
    await expect(this.confirmPrompt).toBeVisible({ timeout: TIMEOUT.xxxlarge });
    await expect(this.deviceIntentDialog.locator(this.providerTerms)).toBeVisible();
    await expect(this.content).toBeHidden();
  }

  @step("Close the Swap result dialog after the device session ends")
  async closeResultDialog() {
    await expect(this.resultDialog).toBeVisible();
    await expect(this.deviceIntentDialog).toBeHidden();
    await this.resultCloseButton.click();
    await expect(this.resultDialog).toBeHidden();
  }

  @step("Verify exchange error text content: $0")
  async verifyExchangeErrorTextContent(text: string) {
    await expect(this.exchangeError).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.exchangeError).toHaveText(text);
    });
  }

  @step("Verify swap completion: $0")
  async verifyExchangeCompletedTextContent(currencyToReceive: string) {
    await expect(this.swapCompletedMessage).toHaveText("Transaction broadcast successfully", {
      timeout: TIMEOUT.xxxlarge,
    });
    await this.softExpect(
      async soft => {
        await soft(this.swapCompletedDescription).toHaveText(
          `Your Swap operation has been sent to the network for confirmation. Please wait for your transaction to be confirmed and for the provider to process and send your ${currencyToReceive}.`,
        );
      },
      { timeout: TIMEOUT.medium },
    );
  }

  @step("Check error message: $0")
  async checkErrorMessage(errorMessage: string) {
    await expect(this.deviceActionError).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.deviceActionError).toContainText(errorMessage);
    });
  }

  @step("Check KYC warning banner is visible")
  async checkKycWarningBannerVisible() {
    await expect(this.providerTerms).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.providerTerms).toContainText("AML/KYC");
    });
  }

  @step("Check share your feedback link is visible")
  async checkShareYourFeedbackLinkVisible() {
    await this.softExpect(async soft => {
      await soft(this.shareYourFeedbackLink).toBeVisible();
      await soft(this.shareYourFeedbackLink).toHaveText(/tell us about your experience/i);
    });
  }
}
