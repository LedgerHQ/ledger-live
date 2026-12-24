import { byId } from "@e2e-mobile/components/ElementHandle";
import { AccountPage } from "@e2e-mobile/pages/accounts/account.page";
import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { step } from "@wdio/allure-reporter";

type SetRecipientOptions = {
  address: string;
  memoTag?: string;
};

export class SendPage {
  private readonly account = new AccountPage();
  private readonly recipientInput = byId("recipient-input");
  private readonly recipientError = byId("send-recipient-error");
  private readonly recipientContinueEnabledButton = byId("enabled-recipient-continue-button");
  private readonly memoTagInput = byId("memo-tag-input");
  private readonly memoTagDrawerTitle = byId("memo-tag-drawer-title");
  private readonly memoTagIgnoreButton = byId("enabled-memo-tag-ignore-button");
  private readonly amountInput = byId("amount-input");
  private readonly amountMaxSwitch = byId("send-amount-max-switch");
  private readonly amountContinueEnabledButton = byId("enabled-amount-continue-button");
  private readonly summaryAmount = byId("send-summary-amount");
  private readonly summaryRecipient = byId("send-summary-recipient");
  private readonly summaryMemoTag = byId("summary-memo-tag");

  async navigateToSendScreen(accountToDebit: Account) {
    await step("Navigate to send screen", async () => {
      await this.account.openViaDeeplink();
      await this.account.goToAccountByName(accountToDebit.accountName);
      await this.account.tapSendOf(accountToDebit);
      await this.recipientInput.waitVisible();
    });
  }

  async setRecipient(options: SetRecipientOptions) {
    const { address, memoTag } = options;
    await step("Set recipient address and optional memo tag", async () => {
      await this.recipientInput.replaceText(address);
      if (memoTag && memoTag !== "noTag") {
        await this.memoTagInput.replaceText(memoTag);
      }
    });
  }

  async expectSendRecipientSuccess() {
    await step("Verify the recipient address is accepted", async () => {
      await this.recipientError.expectNotVisible();
      await this.recipientContinueEnabledButton.expectVisible();
    });
  }

  async recipientContinue(memoTag?: string) {
    await step("Continue to the amount screen", async () => {
      await this.recipientContinueEnabledButton.tap();

      if (memoTag === "noTag") {
        await this.memoTagDrawerTitle.waitVisible();
        await this.memoTagIgnoreButton.tap();
      }
    });
  }

  async setAmountAndContinue(amount: string) {
    await step(`Set amount to ${amount} and continue`, async () => {
      await this.setAmount(amount);
      await this.amountContinue();
    });
  }

  async setAmount(amount: string): Promise<string> {
    return await step(`Set amount to ${amount}`, async () => {
      if (amount === "max") {
        await this.amountMaxSwitch.tap();
      } else {
        await this.amountInput.replaceText(amount);
      }

      return await this.amountInput.getText();
    });
  }

  async amountContinue() {
    await step("Continue to the transaction summary", async () => {
      await this.amountContinueEnabledButton.tap();
    });
  }

  async expectSummaryAmount(amount: string) {
    await step(`Verify the summary amount is ${amount}`, async () => {
      await this.summaryAmount.expectText(amount);
    });
  }

  async expectSummaryRecipient(recipient: string) {
    await step("Verify the recipient address in the summary", async () => {
      await this.summaryRecipient.expectText(recipient);
    });
  }

  async expectSummaryMemoTag(memoTag?: string) {
    await step("Verify the memo tag in the summary", async () => {
      if (memoTag && memoTag !== "noTag") {
        await this.summaryMemoTag.expectText(memoTag);
      } else if (await this.summaryMemoTag.isVisible()) {
        await this.summaryMemoTag.expectText("");
      }
    });
  }
}
