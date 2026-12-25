import { byId } from "@e2e-mobile/components/ElementHandle";
import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { step } from "@wdio/allure-reporter";

export class OperationDetailsPage {
  private readonly title = byId("operationDetails-title");
  private readonly account = byId("operationDetails-account");
  private readonly recipient = byId("operationDetails-recipient0");
  private readonly scrollView = byId("operation-details-scroll-view");
  private readonly operationsType = { OUT: "Sent" };

  async waitForOperationDetails() {
    await step("Wait for operation details", async () => {
      await this.title.waitVisible();
    });
  }

  async checkAccount(account: string) {
    await step(`Check account details ${account}`, async () => {
      await this.account.expectText(account);
    });
  }

  async checkRecipientAddress(recipient: Account) {
    await step(`Check recipient details ${recipient.accountName}`, async () => {
      await this.recipient.scrollTo(this.scrollView);
      if (!recipient.address) throw new Error("Recipient address is undefined");
      await this.recipient.expectText(recipient.address);
    });
  }

  async checkTransactionType(type: keyof typeof this.operationsType) {
    await step(`Check transaction type ${type}`, async () => {
      await this.title.expectText(this.operationsType[type]);
    });
  }
}
