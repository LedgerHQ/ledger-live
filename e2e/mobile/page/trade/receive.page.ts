import { Step } from "jest-allure2-reporter/api";
import { byId } from "@e2e/helpers/elements/native";
import { currencyParam, openDeeplink } from "@e2e/helpers/commonHelpers";
import { isNewReceiveFlowEnabled } from "@e2e/utils/featureFlagUtils";

type ReceivePageHeaderOptions = {
  tickerName: string;
  accountName: string;
};

type ReceiveHelpQuestion = "receiveFromExchange" | "receiveSecurely";

const TRON_NEW_ADDRESS_WARNING =
  "You first need to send at least 0.1 TRX to this address to activate it.";

export default class ReceivePage {
  private readonly baseLink = "receive";

  private readonly scrollView = byId("receive-screen-scrollView");
  private readonly accountAddress = byId("receive-fresh-address");
  private readonly freshAddress = byId("receive-verifyAddress-freshAdress");
  private readonly continueButton = byId("enabled-add-accounts-continue-button");
  private readonly verifyAddressButton = byId("button-verify-my-address");
  private readonly dontVerifyAddressButton = byId("button-DontVerify-my-address");
  private readonly confirmDontVerifyButton = byId("button-confirm-dont-verify");
  private readonly connectDeviceHeader = byId("receive-connect-device-header");
  private readonly networkWarning = byId("receive-network-warning");
  private readonly tronNewAddressWarning = byId("tron-receive-newAddress-warning");
  private readonly tronNewAddressWarningDescription = byId(
    "tron-receive-newAddress-warning-description",
  );
  private readonly deviceDeprecationTitle = byId("warning-deprecation-title");
  // Button prefixes its testID with enabled- or disabled-.
  private readonly deviceDeprecationContinueButton = byId(
    /^(enabled|disabled)-warning-deprecation-continue$/,
  );
  private readonly addressScreen = byId("receive-address");
  private readonly addressCloseButton = byId("receive-address-close");
  private readonly addressScrollView = byId("receive-address-scrollView");
  private readonly addressSummary = byId("receive-address-summary");
  private readonly addressValue = byId("receive-address-value");
  private readonly addressQrCode = byId("receive-address-qr-code");
  private readonly copyTile = byId("receive-address-copy");
  private readonly verifyTile = byId("receive-address-verify");
  private readonly verifyHint = byId("receive-address-verify-hint");
  private readonly verifyHintGotItButton = byId("receive-address-verify-hint-got-it");
  private readonly addressDisplayed = byId("receive-address-displayed");
  private readonly addressDisplayedGotItButton = byId("receive-address-displayed-got-it");
  private readonly memoCard = byId("receive-address-memo-card");
  private readonly memoPanel = byId("receive-address-memo-panel");
  private readonly memoGotItButton = byId("receive-address-memo-got-it");
  private readonly helpCard = byId("receive-address-help-card");
  private readonly helpPanel = byId("receive-address-help-panel");
  private readonly helpQuestion = (question: ReceiveHelpQuestion) =>
    byId(`receive-address-help-${question}`);
  private readonly accountName = (name: string) => byId(`receive-account-name-${name}`);
  private readonly confirmationTitle = (ticker: string) =>
    byId(`receive-confirmation-title-${ticker}`);
  private readonly qrCodeContainer = (accountName: string) =>
    byId(`receive-qr-code-container-${accountName}`);

  @Step("Open receive via deeplink")
  async openViaDeeplink(): Promise<void> {
    await openDeeplink(this.baseLink);
  }

  @Step("Receive via deeplink {{{0}}}")
  async receiveViaDeeplink(currencyLong?: string): Promise<void> {
    const link = currencyLong ? this.baseLink + currencyParam + currencyLong : this.baseLink;
    await openDeeplink(link);
  }

  @Step("Accept to verify address")
  async selectVerifyAddress(): Promise<void> {
    await this.verifyAddressButton.tap();
  }

  @Step("Expect the device deprecation warning screen {{{0}}}")
  async expectDeviceDeprecationWarning(expectedTitle: string): Promise<void> {
    // The device name is rendered with non-breaking spaces.
    await this.deviceDeprecationTitle.expectText(expectedTitle, {
      normaliseWhitespace: true,
      containing: true,
    });
    await this.deviceDeprecationContinueButton.expectExist();
  }

  @Step("Continue past the device deprecation warning")
  async continueDeviceDeprecationWarning(): Promise<void> {
    await this.deviceDeprecationContinueButton.tap();
  }

  @Step("Get the fresh address displayed")
  async getFreshAddressDisplayed(): Promise<string> {
    return await this.freshAddress.getText();
  }

  @Step("Continue to create account")
  async continueCreateAccount(): Promise<void> {
    await this.continueButton.tap();
  }

  @Step("Select dont verify address")
  async selectDontVerifyAddress(): Promise<void> {
    await this.dontVerifyAddressButton.tap();
  }

  @Step("Select reconfirm dont verify")
  async selectReconfirmDontVerify(): Promise<void> {
    await this.confirmDontVerifyButton.tap();
  }

  @Step("Expect receive page header {{{0.tickerName}}} for {{{0.accountName}}}")
  private async expectReceivePageHeader(options: ReceivePageHeaderOptions): Promise<void> {
    const { tickerName, accountName } = options;
    await this.accountAddress.waitVisible();
    await this.confirmationTitle(tickerName).waitVisible();
    await this.confirmationTitle(tickerName).expectVisible();
    await this.accountName(accountName).expectVisible();
  }

  @Step("Expect account receive page is displayed for {{{0.accountName}}} ({{{0.tickerName}}})")
  async expectReceivePageIsDisplayed(options: ReceivePageHeaderOptions): Promise<void> {
    const { tickerName, accountName } = options;
    const qrCodeContainer = this.qrCodeContainer(accountName);

    await this.expectReceivePageHeader({ tickerName, accountName });
    await qrCodeContainer.scrollTo(this.scrollView);
    await qrCodeContainer.expectVisible();
  }

  @Step("Expect receive warning page is displayed for {{{0.accountName}}} ({{{0.tickerName}}})")
  async expectReceiveWarningPageIsDisplayed(options: ReceivePageHeaderOptions): Promise<void> {
    const { tickerName, accountName } = options;
    await this.expectReceivePageHeader({ tickerName, accountName });
  }

  @Step("Verify address {{{0}}}")
  async verifyAddress(address: string): Promise<void> {
    await this.accountAddress.expectText(address);
  }

  @Step("Expect given address is displayed on receive page {{{0}}}")
  async expectAddressIsCorrect(address: string): Promise<void> {
    await this.accountAddress.expectText(address);
  }

  @Step("Expect tron new address warning")
  async expectTronNewAddressWarning(): Promise<void> {
    await this.tronNewAddressWarning.scrollTo(this.scrollView);
    await this.tronNewAddressWarning.expectVisible();
    await this.tronNewAddressWarningDescription.expectText(TRON_NEW_ADDRESS_WARNING);
  }

  @Step("Expect receive network warning message for {{{0}}}")
  async expectSendCurrencyTokensWarningMessage(expectedWarningMessage: string): Promise<void> {
    await this.networkWarning.scrollTo(this.scrollView);
    await this.networkWarning.expectVisible();
    await this.networkWarning.expectText(expectedWarningMessage);
  }

  @Step("Refuse to verify address")
  async doNotVerifyAddress(): Promise<void> {
    await this.selectDontVerifyAddress();
    await this.selectReconfirmDontVerify();
  }

  @Step("Expect device connection screen")
  async expectDeviceConnectionScreen(): Promise<void> {
    await this.connectDeviceHeader.waitVisible();
    await this.connectDeviceHeader.expectText("Connect Device");
  }

  // Read here: a spec runs in the Jest VM, where the flags `app.init` merged are not set.
  usesNewFlow(): boolean {
    return isNewReceiveFlowEnabled();
  }

  @Step("Expect the new receive screen to be displayed")
  async expectAddressScreenDisplayed(): Promise<void> {
    await this.addressScreen.waitVisible();
  }

  @Step("Expect the address summary to be visible")
  async expectAddressSummaryVisible(): Promise<void> {
    await this.addressSummary.waitVisible();
  }

  @Step("Expect the QR code to be visible")
  async expectQrCodeVisible(): Promise<void> {
    await this.addressQrCode.expectVisible();
  }

  @Step("Expect the Verify tile to be enabled")
  async expectVerifyEnabled(): Promise<void> {
    await this.verifyTile.expectEnabled();
  }

  @Step("Expect the new receive screen to show an address")
  async expectAddressShown(): Promise<void> {
    await this.expectAddressScreenDisplayed();
    await this.expectAddressSummaryVisible();
    await this.expectQrCodeVisible();
    await this.expectVerifyEnabled();
  }

  // The address wraps over two lines: the text carries a line break the address does not.
  @Step("Get the address displayed on the new receive screen")
  async getAddressDisplayed(): Promise<string> {
    return (await this.addressValue.getText()).replaceAll(/\s+/g, "");
  }

  @Step("Expect the address displayed on the new receive screen to be {{{0}}}")
  async expectAddress(address: string): Promise<void> {
    jestExpect(await this.getAddressDisplayed()).toBe(address);
  }

  @Step("Copy the address")
  async copyAddress(): Promise<void> {
    await this.copyTile.tap();
  }

  @Step("Expect the Copy tile to read {{0}}")
  async expectCopyTileLabel(expectedLabel: string): Promise<void> {
    await this.copyTile.expectLabel(expectedLabel);
  }

  @Step("Expect the verify hint to be visible")
  async expectVerifyHintVisible(): Promise<void> {
    await this.verifyHint.waitExist();
  }

  @Step("Expect the verify hint to be hidden")
  async expectVerifyHintHidden(): Promise<void> {
    await this.verifyHint.waitNotExist();
  }

  @Step("Dismiss the verify hint")
  async dismissVerifyHint(): Promise<void> {
    // The hint floats above its parent's layout box: waitVisible never accepts it on Android.
    await this.verifyHintGotItButton.tapExisting();
  }

  @Step("Tap Verify")
  async tapVerify(): Promise<void> {
    await this.verifyTile.tap();
  }

  @Step("Expect the address to be securely displayed on the device")
  async expectAddressSecurelyDisplayed(): Promise<void> {
    await this.addressDisplayed.waitVisible();
  }

  @Step("Close the address securely displayed screen")
  async closeAddressSecurelyDisplayed(): Promise<void> {
    await this.addressDisplayedGotItButton.tap();
    await this.addressDisplayed.waitNotExist();
  }

  @Step("Expect the memo card to be visible")
  async expectMemoCard(): Promise<void> {
    await this.addressScreen.waitVisible();
    await this.memoCard.scrollTo(this.addressScrollView);
    await this.memoCard.expectVisible();
  }

  @Step("Expect no memo card")
  async expectNoMemoCard(): Promise<void> {
    await this.addressSummary.waitVisible();
    await this.memoCard.expectNotVisible();
  }

  @Step("Open the memo card")
  async openMemoCard(): Promise<void> {
    await this.memoCard.scrollTo(this.addressScrollView);
    await this.memoCard.tap();
    await this.memoPanel.waitFullyVisible();
  }

  @Step("Close the memo sheet")
  async closeMemoSheet(): Promise<void> {
    await this.memoGotItButton.tap();
    await this.memoPanel.waitNotExist();
  }

  @Step("Open the help sheet")
  async openHelpSheet(): Promise<void> {
    await this.helpCard.scrollTo(this.addressScrollView);
    await this.helpCard.tap();
    await this.helpPanel.waitFullyVisible();
  }

  @Step("Expect the help question {{0}} to be visible")
  async expectHelpQuestionVisible(question: ReceiveHelpQuestion): Promise<void> {
    await this.helpQuestion(question).expectVisible();
  }

  @Step("Close the new receive screen")
  async closeAddressScreen(options?: { onlyIfVisible: boolean }): Promise<void> {
    if (options?.onlyIfVisible && !(await this.addressCloseButton.isVisible())) {
      return;
    }
    await this.addressCloseButton.tap();
    await this.addressScreen.waitNotExist();
  }
}
