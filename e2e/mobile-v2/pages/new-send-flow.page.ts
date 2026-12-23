import { byId } from "@e2e-mobile/components/ElementHandle";
import { AccountPage } from "@e2e-mobile/pages/accounts/account.page";
import { isFeatureEnabledForCurrency } from "@e2e-mobile/utils/featureFlags";
import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { step } from "@wdio/allure-reporter";

type SetRecipientAndContinueOptions = {
  address: string | undefined;
  memoTag?: string;
};

export class NewSendFlowPage {
  private readonly account = new AccountPage();
  private readonly recipientInput = byId("recipient-input");
  private readonly addressConfirm = byId("new-send-flow-address-confirm");
  private readonly memoInput = byId("send-memo-input");
  private readonly skipMemoContent = byId("send-skip-memo-content");
  private readonly skipMemoConfirm = byId("send-skip-memo-confirm");
  private readonly amountModeToggle = byId("amount-mode-toggle");
  private readonly keyboardKey = (char: string) =>
    byId(char === "." ? "keyboard-key-decimal" : `keyboard-key-${char}`);
  private readonly amountContinueButton = byId("enabled-amount-continue-button");
  private readonly signaturePrompt = byId("send-signature-prompt");
  private readonly successViewTransaction = byId("send-confirmation-success-view-transaction");

  async navigateToTokenSendScreen(parentAccountName: string, tokenAccount: Account) {
    await step("Navigate to token send screen", async () => {
      await this.account.openViaDeeplink();
      await this.account.goToAccountByName(parentAccountName);
      const mainAccount = tokenAccount.parentAccount ?? tokenAccount;
      if (isFeatureEnabledForCurrency("accountDetail", mainAccount.currency.id)) {
        await this.account.tapSendOf(tokenAccount);
      } else {
        await this.account.navigateToTokenInAccount(tokenAccount);
        await this.account.tapSend();
      }
      await this.recipientInput.waitVisible();
    });
  }

  async setRecipientAndContinueNewFlow(options: SetRecipientAndContinueOptions) {
    const { address, memoTag } = options;
    await step("Fill recipient address and continue", async () => {
      if (!address) throw new Error("Recipient address is not set");
      await this.recipientInput.replaceText(address);

      if (memoTag && memoTag !== "noTag") {
        await this.memoInput.replaceText(memoTag);
      }

      await this.addressConfirm.tap();

      if (memoTag === "noTag") {
        await this.skipMemoContent.waitVisible();
        await this.skipMemoConfirm.tap();
        await this.skipMemoContent.waitNotVisible();
      }

      await this.amountModeToggle.waitVisible();
    });
  }

  async setAmountAndReviewNewFlow(amount: string) {
    await step(`Click review to proceed to signature ${amount}`, async () => {
      await this.setAmountNewFlow(amount);
      await this.tapReviewNewFlow();
    });
  }

  async setAmountNewFlow(amount: string) {
    await step(`Fill crypto amount: ${amount}`, async () => {
      await this.amountModeToggle.tap();
      for (const char of amount) {
        await this.keyboardKey(char).tap();
      }
    });
  }

  async tapReviewNewFlow() {
    await step("Click review", async () => {
      await this.amountContinueButton.tap();
    });
  }

  async waitForSignature() {
    await step("Wait for signature screen or device action loader", async () => {
      await this.signaturePrompt.waitVisible();
    });
  }

  async waitForSuccessConfirmation() {
    await step("Wait for the success confirmation screen", async () => {
      await this.successViewTransaction.waitVisible();
    });
  }

  async tapViewTransaction() {
    await step("Wait for and tap success confirmation screen", async () => {
      await this.successViewTransaction.tap();
    });
  }
}
