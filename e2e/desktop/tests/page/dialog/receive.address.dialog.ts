import { expect } from "@playwright/test";
import { Dialog } from "tests/component/dialog.component";
import { step } from "tests/misc/reporters/step";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

type ReceiveAddressOption = "transparent" | "shielded";
type ReceiveHelpQuestion = "receiveFromExchange" | "receiveSecurely";
type ReceiveNotice = "tronInactiveAccount";

const HELP_URLS: Record<ReceiveHelpQuestion, string> = {
  receiveFromExchange: "https://support.ledger.com/article/13108505155485-zd",
  receiveSecurely: "https://support.ledger.com/article/4404389453841-zd",
};

export class ReceiveAddressDialog extends Dialog {
  private readonly root = this.page.getByTestId("receive-address");
  private readonly summary = this.page.getByTestId("receive-address-summary");
  private readonly qrCode = this.page.getByTestId("receive-address-qr-code");
  private readonly addressText = this.page.getByTestId("receive-address-text");
  private readonly copyButton = this.page.getByTestId("receive-address-copy");
  private readonly verifyButton = this.page.getByTestId("receive-address-verify");
  private readonly verifyHint = this.page.getByTestId("receive-address-verify-hint");
  private readonly verifyHintGotItButton = this.verifyHint.getByRole("button", { name: "Got it" });
  private readonly memoCard = this.page.getByTestId("receive-address-memo-card");
  private readonly memoPanel = this.page.getByTestId("receive-address-memo-panel");
  private readonly helpCard = this.page.getByTestId("receive-address-help-card");
  private readonly helpPanel = this.page.getByTestId("receive-address-help-panel");
  private readonly helpQuestion = (question: ReceiveHelpQuestion) =>
    this.page.getByTestId(`receive-address-help-${question}`);
  private readonly addressOption = (option: ReceiveAddressOption) =>
    this.page.getByTestId(`receive-address-option-${option}`);
  private readonly notice = (notice: ReceiveNotice) =>
    this.page.getByTestId(`receive-address-notice-${notice}`);
  private readonly continueOnDevice = this.page.getByTestId(
    "receive-verify-address-continue-on-device",
  );
  private readonly addressDisplayed = this.page.getByTestId("receive-address-displayed");
  private readonly addressDisplayedGotItButton = this.page.getByTestId(
    "receive-address-displayed-got-it",
  );

  private readonly tronInactiveAccountMessage =
    "Send at least 0.1 TRX to this address first to activate it.";

  @step("Expect the receive address dialog to show the address")
  async expectAddressShown() {
    await expect(this.root).toBeVisible();
    await expect(this.summary).toBeVisible({ timeout: TIMEOUT.large });
    await expect(this.addressText).not.toBeEmpty();
    await this.softExpect(async soft => {
      await soft(this.qrCode).toBeVisible();
      await soft(this.copyButton).toBeEnabled();
      await soft(this.verifyButton).toBeEnabled();
      await soft(this.helpCard).toBeVisible();
    });
  }

  @step("Retrieve the receive address displayed")
  async getAddressDisplayed() {
    await expect(this.addressText).not.toBeEmpty({ timeout: TIMEOUT.large });
    return (await this.addressText.textContent())?.trim() ?? "";
  }

  @step("Expect the receive address to be $0")
  async expectAddress(address: string) {
    await expect(this.addressText).toHaveText(address, { timeout: TIMEOUT.large });
  }

  @step("Select the $0 address")
  async selectAddressOption(option: ReceiveAddressOption) {
    await this.addressOption(option).click();
  }

  @step("Copy the address")
  async copyAddress() {
    await this.copyButton.click();
  }

  @step("Expect the address to be copied")
  async expectAddressCopied() {
    await expect(this.copyButton).toContainText("Copied");
  }

  @step("Expect the verify hint to be visible")
  async expectVerifyHint() {
    await expect(this.verifyHint).toBeVisible();
  }

  @step("Expect the verify hint to be hidden")
  async expectNoVerifyHint() {
    await expect(this.verifyHint).toBeHidden();
  }

  @step("Dismiss the verify hint")
  async dismissVerifyHint() {
    await this.verifyHintGotItButton.click();
  }

  @step("Click Verify")
  async clickVerify() {
    await this.verifyButton.click();
  }

  @step("Expect the address to be securely displayed on the device")
  async expectAddressSecurelyDisplayed() {
    await expect(this.addressDisplayed).toBeVisible({ timeout: TIMEOUT.large });
    await this.softExpect(async soft => {
      await soft(this.addressDisplayed).toContainText("Address securely displayed");
    });
  }

  @step("Expect the verification to wait for the device")
  async expectContinueOnDevice() {
    await expect(this.continueOnDevice).toBeVisible({ timeout: TIMEOUT.large });
  }

  @step("Close the address securely displayed screen")
  async closeAddressSecurelyDisplayed() {
    await this.addressDisplayedGotItButton.click();
    await expect(this.addressDisplayed).toBeHidden();
  }

  @step("Expect the memo card to be visible")
  async expectMemoCard() {
    await expect(this.memoCard).toBeVisible();
  }

  @step("Expect no memo card")
  async expectNoMemoCard() {
    await expect(this.summary).toBeVisible({ timeout: TIMEOUT.large });
    await expect(this.memoCard).toBeHidden();
  }

  @step("Open the memo card")
  async openMemoCard() {
    await this.memoCard.click();
    await expect(this.memoPanel).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.memoPanel).toContainText("Need a Tag/Memo?");
    });
  }

  @step("Close the memo panel")
  async closeMemoPanel() {
    await this.memoPanel.getByRole("button", { name: "Got it" }).click();
    await expect(this.memoPanel).toBeHidden();
  }

  @step("Open the help panel")
  async openHelpPanel() {
    await this.helpCard.click();
    await expect(this.helpPanel).toBeVisible();
  }

  @step("Open the help question $0")
  async openHelpQuestion(question: ReceiveHelpQuestion) {
    await this.captureExternalUrls();
    await this.helpQuestion(question).click();
  }

  @step("Expect the help article of $0 to be opened")
  async expectHelpArticleOpened(question: ReceiveHelpQuestion) {
    await expect.poll(() => this.getOpenedExternalUrls()).toContain(HELP_URLS[question]);
  }

  @step("Expect the Tron inactive account notice")
  async expectTronInactiveAccountNotice() {
    await expect(this.notice("tronInactiveAccount")).toBeVisible({ timeout: TIMEOUT.large });
    await this.softExpect(async soft => {
      await soft(this.notice("tronInactiveAccount")).toContainText(this.tronInactiveAccountMessage);
    });
  }

  // The help links open the system browser through the main process.
  private async captureExternalUrls() {
    if (!this.electronApp) throw new Error("No electronApp instance");
    await this.electronApp.evaluate(({ shell }) => {
      const openedUrls: string[] = [];
      Object.assign(globalThis, { e2eOpenedExternalUrls: openedUrls });
      shell.openExternal = (url: string) => {
        openedUrls.push(url);
        return Promise.resolve();
      };
    });
  }

  private async getOpenedExternalUrls(): Promise<string[]> {
    if (!this.electronApp) throw new Error("No electronApp instance");
    const openedUrls: unknown = await this.electronApp.evaluate(() =>
      Reflect.get(globalThis, "e2eOpenedExternalUrls"),
    );
    return Array.isArray(openedUrls) ? openedUrls.map(String) : [];
  }
}
