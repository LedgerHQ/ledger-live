import { expect } from "@playwright/test";
import { Modal } from "tests/component/modal.component";
import { step } from "tests/misc/reporters/step";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { ReceiveFundsOptionsType } from "@ledgerhq/live-e2e-shared/enum/ReceiveFundsOptions";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

export class ReceiveModal extends Modal {
  private verifyAddressOnDeviceLabel = this.page.locator(
    "text=Verify that the shared address exactly matches the one on your device",
  );
  private approveLabel = this.page.locator("text=Address shared securely");
  private receiveAddressValue = (address: string) =>
    this.page.getByTestId("modal-content").locator(`text=${address}`);
  private addressDisplayedValue = this.page.locator("#address-field");
  private selectAccount = this.page.getByText("Choose a crypto asset");
  private warningMessage = this.page.locator('div[type="warning"]');
  private receiveMenu = this.page.getByTestId("receive-step-options");
  private privateAddressBlock = this.page.getByTestId("receive-private-address-block");
  private privateAddressField = this.privateAddressBlock.locator("#address-field");
  private deviceDeprecationTitle = this.page.getByTestId("warning-deprecation-title");
  private deviceDeprecationContinueButton = this.page.getByTestId("warning-deprecation-continue");
  private receiveFundsOptionId = (receiveFundsOption: ReceiveFundsOptionsType) =>
    `receive-step-options-${receiveFundsOption}`;
  readonly selectAccountInput = this.page.locator('[placeholder="Search"]');

  private sendAssetWarningMessage = (
    account: Account,
    specificTokens: string,
  ) => `Please only send ${account.currency.ticker} or ${specificTokens} tokens to ${account.currency.name} accounts. 
          Sending other crypto assets may result in the permanent loss of funds.`;
  private sendTronAddressActivationWarningMessage =
    "You first need to send at least 0.1 TRX to this address to activate it. Learn more";

  @step("Select token")
  async selectToken(SubAccount: Account) {
    await this.selectAccount.click();
    await this.selectAccountInput.fill(SubAccount.currency.name);
    await this.selectAccountInput.press("Enter");
  }

  @step("Retrieve address displayed")
  async getAddressDisplayed() {
    const text = await this.addressDisplayedValue.textContent();
    return text ? text?.split(" ")[0] : "";
  }

  @step("Verify receive address correctness $0")
  async expectValidReceiveAddress(address: string) {
    await expect(this.verifyAddressOnDeviceLabel).toBeVisible();
    await expect(this.receiveAddressValue(address)).toBeVisible();
    expect(await this.addressDisplayedValue.innerText()).toEqual(address);
  }

  @step("Verify approve label visibility")
  async expectApproveLabel() {
    await expect(this.approveLabel).toBeVisible();
  }

  @step("Verify send currency / tokens warning message $1")
  async verifySendCurrencyTokensWarningMessage(account: Account, specificTokens: string) {
    await expect(this.warningMessage).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.warningMessage).toContainText(
        this.sendAssetWarningMessage(account, specificTokens),
      );
    });
  }

  @step("Verify receive menu visibility")
  async expectReceiveMenu() {
    await expect(this.receiveMenu).toBeVisible();
  }

  @step("Click receive button")
  async clickReceive() {
    await this.page.getByTestId(this.receiveFundsOptionId("crypto")).click();
  }

  @step("Verify TRON address activation warning message")
  async verifyTronAddressActivationWarningMessage() {
    await expect(this.warningMessage).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.warningMessage).toContainText(this.sendTronAddressActivationWarningMessage);
    });
  }

  @step("Verify private/shielded address block visibility")
  async expectPrivateAddressBlockVisible() {
    await expect(this.privateAddressBlock).toBeVisible();
  }

  @step("Verify private/shielded address correctness $0")
  async expectValidPrivateAddress(address: string) {
    await this.softExpect(
      async soft => {
        await soft(this.privateAddressField).toHaveText(address);
      },
      { timeout: TIMEOUT.large },
    );
  }

  @step("Verify device deprecation warning screen for $0")
  async expectDeviceDeprecationWarning(deviceName: string) {
    await expect(this.deviceDeprecationTitle).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.deviceDeprecationTitle).toContainText(
        `support on ${deviceName}™ via Ledger Wallet™ will end`,
      );
      await soft(this.deviceDeprecationContinueButton).toBeVisible();
    });
  }

  @step("Continue past the device deprecation warning")
  async continueDeviceDeprecationWarning() {
    await this.deviceDeprecationContinueButton.click();
  }
}
