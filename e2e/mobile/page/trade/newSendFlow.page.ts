import { Step } from "jest-allure2-reporter/api";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { escapeRegExp } from "@e2e/helpers/commonHelpers";
import { byId, byIdAndText, byIdWithDescendantText } from "@e2e/helpers/elements/native";
import { isAccountDetailEnabled } from "@e2e/utils/featureFlagUtils";
import { retryUntilTimeout } from "@e2e/utils/retry";
import { TIMEOUT } from "@e2e/utils/timeouts";

const wholeTextContaining = (text: string) =>
  new RegExp(String.raw`^[\s\S]*${escapeRegExp(text)}[\s\S]*$`);
/** The number before the TRX code; NaN when the text shows no TRX amount. */
const trxAmount = (text: string): number => {
  const words = text.trim().split(/\s+/);
  const code = words.indexOf("TRX");
  return code > 0 ? Number(words[code - 1].replaceAll(",", "")) : Number.NaN;
};

type SetRecipientAndContinueOptions = {
  address: string | undefined;
  memoTag?: string;
};

export type BalanceType = "public" | "private";

type FeePaymentOptionFeeOptions = {
  optionId: string;
  fee: string;
};

type FeePaymentOptionNoteOptions = {
  optionId: string;
  note: string;
};

type ExpectMemoRejectsNonNumericInputOptions = {
  rawInput: string;
  expectedSanitizedValue?: string;
};

export default class NewSendFlowPage {
  private readonly balanceTypeScreen = byId("balance-type-screen");
  private readonly balanceTypeOption = (optionId: BalanceType) => byId(`balance-type-${optionId}`);
  private readonly recipientInput = byId("recipient-input");
  private readonly skipMemoContent = byId("send-skip-memo-content");
  private readonly skipMemoConfirm = byId("send-skip-memo-confirm");
  private readonly addressConfirm = byId("new-send-flow-address-confirm");
  private readonly memoInput = byId("send-memo-input");
  private readonly memoTypeSelect = byId("send-memo-type-select");
  private readonly memoTypeOption = (value: string) => byId(`send-memo-type-option-${value}`);
  private readonly amountModeToggle = byId("amount-mode-toggle");
  private readonly keyboardKey = (char: string) =>
    byId(char === "." ? "keyboard-key-decimal" : `keyboard-key-${char}`);
  private readonly amountContinueButton = byId("enabled-amount-continue-button");
  private readonly signaturePrompt = byId("send-signature-prompt");
  private readonly successViewTransaction = byId("send-confirmation-success-view-transaction");

  private readonly amountInput = byId("amount-input");
  private readonly quickActionMax = byId("send-quick-actions-max");
  private readonly successConfirmation = byId("send-confirmation-success");
  private readonly sponsoredFeeValue = byId("send-sponsored-fee-value");
  private readonly feePaymentEntry = byId("send-fee-payment-entry");
  private readonly feePaymentPendingSpinner = byId("send-fee-payment-pending-spinner");
  private readonly networkFeesValue = byId("send-network-fees-value");
  private readonly networkFeesSecondaryValue = byId("send-network-fees-secondary-value");
  private readonly sponsoredRentArriving = byId("send-sponsored-rent-arriving");
  private readonly feePaymentOptionsContent = byId("send-fee-payment-options");
  private readonly feePaymentConfirm = byId("send-fee-payment-confirm");
  private readonly feePaymentOption = (optionId: string) =>
    byId(`send-fee-payment-option-${optionId}`);
  // A string matches the whole text, so "0.85 USDT" doesn't match "10.85 USDT".
  private readonly feePaymentOptionFeeShowing = (options: FeePaymentOptionFeeOptions) => {
    const { optionId, fee } = options;
    return byIdWithDescendantText({ id: `send-fee-payment-option-${optionId}-fee`, text: fee });
  };
  private readonly feePaymentOptionNoteShowing = (options: FeePaymentOptionNoteOptions) => {
    const { optionId, note } = options;
    return byIdAndText({ id: `send-fee-payment-option-${optionId}-note`, text: note });
  };
  private readonly sponsoredRentSignaturePrompt = byId("send-sponsored-rent-signature-prompt");
  private readonly sponsoredPolling = byId("send-sponsored-polling");
  private readonly sponsoredFailure = byId("send-sponsored-failure");
  private readonly sponsoredFailureMessageShowing = (text: string) =>
    byIdAndText({ id: "send-sponsored-failure-description", text: wholeTextContaining(text) });
  private readonly sponsoredFailureRetryShowing = (text: string) =>
    byIdWithDescendantText({ id: "send-sponsored-failure-retry", text: wholeTextContaining(text) });
  private readonly retryBlockedBanner = byId("send-sponsored-failure-retry-blocked");
  private readonly sponsoredFailureCancel = byId("send-sponsored-failure-cancel");

  private readonly contactAddressPicker = byId("pay-contact-address-picker");
  private readonly recipientCardAvatar = byId("send-recipient-card-avatar");
  private readonly recipientCardTitle = byId("send-recipient-card-title");
  private readonly recipientCardSend = byId("send-recipient-card-send");
  private readonly recipientCardAddContact = byId("send-recipient-card-add-contact");
  private readonly recipientContactName = byId("recipient-contact-name");
  private readonly contactCompactRow = (contactId: string) =>
    byId(`contacts-compact-row-${contactId}`);
  private readonly contactAddressRow = (addressId: string) =>
    byId(`pay-contact-address-row-${addressId}`);

  @Step("Navigate to token send screen")
  async navigateToTokenSendScreen(parentAccountName: string, tokenAccount: Account) {
    await app.account.openViaDeeplink();
    await app.account.goToAccountByName(parentAccountName);
    if (isAccountDetailEnabled()) {
      await app.account.tapSendOf(tokenAccount);
      return;
    }
    await app.account.navigateToTokenInAccount(tokenAccount);
    await app.account.tapSend();
  }

  async isBalanceTypeScreenVisible(timeout: number) {
    return await this.balanceTypeScreen.isVisible(timeout);
  }

  async isRecipientInputVisible(timeout: number) {
    return await this.recipientInput.isVisible(timeout);
  }

  @Step("Select balance type: {{{0}}}")
  async selectBalanceType(optionId: BalanceType) {
    await this.balanceTypeOption(optionId).tap();
    await this.recipientInput.waitVisible();
  }

  @Step("Fill recipient address and continue: {{{0.address}}}")
  async setRecipientAndContinueNewFlow(options: SetRecipientAndContinueOptions) {
    const { address, memoTag } = options;
    if (!address) throw new Error("Recipient address is not set");
    await this.recipientInput.replaceText(address);

    if (memoTag && memoTag !== "noTag") {
      await this.memoInput.replaceText(memoTag);
    }

    await this.addressConfirm.tap();

    if (memoTag === "noTag") {
      await this.skipMemoContent.waitFullyVisible();
      await this.skipMemoConfirm.tap();
      await this.skipMemoContent.waitNotVisible();
    }
  }

  @Step("Type recipient address (stay on recipient step): {{{0}}}")
  async typeRecipientNewFlow(address: string | undefined) {
    if (!address) throw new Error("Recipient address is not set");
    await this.recipientInput.replaceText(address);
  }

  @Step("Open memo type dropdown and expect options: {{{0}}}")
  async expectMemoTypeOptions(optionValues: string[]) {
    await this.memoTypeSelect.tap();
    for (const optionValue of optionValues) {
      await this.memoTypeOption(optionValue).waitVisible();
    }
  }

  @Step("Expect memo field to reject non-numeric input: {{{0.rawInput}}}")
  async expectMemoRejectsNonNumericInput(options: ExpectMemoRejectsNonNumericInputOptions) {
    const { rawInput, expectedSanitizedValue = "" } = options;
    await this.memoInput.replaceText(rawInput);
    // XRP tags are numeric-only: non-digits are stripped by sanitizeMemoValue, so the
    // field never holds the rejected characters.
    await this.memoInput.expectText(expectedSanitizedValue);
  }

  @Step("Expect memo field to retain numeric input: {{{0}}}")
  async expectMemoRetainsNumericInput(numericInput: string) {
    await this.memoInput.replaceText(numericInput);
    await this.memoInput.expectText(numericInput);
  }

  @Step("Fill crypto amount: {{{0}}}")
  async setAmountNewFlow(amount: string) {
    // The amount step opens in fiat mode, so an untoggled "0.01" is $0.01, not 0.01 crypto —
    // the Speculos assertions compare against the crypto amount.
    await this.amountModeToggle.tap();
    for (const char of amount) {
      await this.keyboardKey(char).tap();
    }
  }

  @Step("Select maximum amount")
  async selectMaxAmount() {
    await this.quickActionMax.tap();
  }

  @Step("Verify the crypto amount settles at {{{0}}}")
  async expectCryptoAmount(amount: string) {
    await retryUntilTimeout({
      fn: async () => {
        const shown = await this.amountInput.getText();
        if (shown !== amount) throw new Error(`The amount is ${shown}, expected ${amount}`);
      },
    });
  }

  @Step("Click review to proceed to signature {{{0}}}")
  async setAmountAndReviewNewFlow(amount: string) {
    await this.setAmountNewFlow(amount);
    await this.tapReviewNewFlow();
  }

  @Step("Click review")
  async tapReviewNewFlow() {
    await this.amountContinueButton.tap();
  }

  @Step("Open the fee payment options")
  async openFeePayment() {
    // The entry shows, disabled, while the eligibility check is out: a tap then opens nothing.
    // Before the check starts neither the entry nor its spinner exists, so wait for the entry first.
    await this.feePaymentEntry.waitVisible();
    await this.feePaymentPendingSpinner.waitNotVisible();
    await this.feePaymentEntry.tap();
    await this.feePaymentOptionsContent.waitFullyVisible();
  }

  @Step("Verify fee payment option {{{0.optionId}}} costs {{{0.fee}}}")
  async expectFeePaymentOptionFee(options: FeePaymentOptionFeeOptions) {
    await this.feePaymentOptionFeeShowing(options).waitVisible();
  }

  @Step("Verify fee payment option {{{0.optionId}}} can't be picked: {{{0.note}}}")
  async expectFeePaymentOptionDisabled(options: FeePaymentOptionNoteOptions) {
    await this.feePaymentOptionNoteShowing(options).waitVisible();
    // iOS reports the disabled card as enabled, so check that a tap and Confirm leave it unpicked.
    await this.selectFeePaymentOption(options.optionId);
    await this.confirmFeePayment();
    await this.feePaymentEntry.waitVisible();
    await this.sponsoredFeeValue.expectNotExist();
  }

  @Step("Select fee payment option: {{{0}}}")
  async selectFeePaymentOption(optionId: string) {
    await this.feePaymentOption(optionId).tap();
  }

  @Step("Confirm the fee payment option")
  async confirmFeePayment() {
    await this.feePaymentConfirm.tap();
    await this.feePaymentConfirm.waitNotVisible();
  }

  @Step("Pay the network fee with fee payment option: {{{0}}}")
  async payFeeWith(optionId: string) {
    await this.openFeePayment();
    await this.selectFeePaymentOption(optionId);
    await this.confirmFeePayment();
  }

  @Step("Verify the network fee is paid with the sponsored option")
  async expectSponsoredFeeSelected() {
    await this.sponsoredFeeValue.waitVisible();
  }

  @Step("Verify the paid rent is shown as arriving")
  async expectRentArriving() {
    await this.sponsoredRentArriving.waitVisible();
  }

  @Step("Verify no rent is offered")
  async expectNoFeePaymentOffer() {
    await this.feePaymentEntry.waitNotVisible();
  }

  // TRX is the main value without a countervalue, else the secondary value after the fiat one.
  // NaN while the fee shows no TRX amount yet, which no comparison passes.
  private async networkFeeTrx(): Promise<number> {
    const main = trxAmount(await this.networkFeesValue.getText());
    return Number.isNaN(main) ? trxAmount(await this.networkFeesSecondaryValue.getText()) : main;
  }

  private waitForNetworkFeeTrx(passes: (fee: number) => boolean, expected: string) {
    return retryUntilTimeout({
      fn: async () => {
        const fee = await this.networkFeeTrx();
        if (!passes(fee)) throw new Error(`The network fee is ${fee} TRX, expected ${expected}`);
        return fee;
      },
    });
  }

  @Step("Read the network fee in TRX once it is estimated for the amount")
  async settledNetworkFeeTrx(): Promise<number> {
    await this.amountContinueButton.waitVisible();
    return this.waitForNetworkFeeTrx(fee => fee > 0, "above 0 TRX");
  }

  @Step("Verify the network fee dropped below {{{0}}} TRX once the rent landed")
  async expectFeeDroppedOnRentDelivery(feeBefore: number) {
    await this.sponsoredRentArriving.waitNotVisible();
    await this.waitForNetworkFeeTrx(fee => fee < feeBefore, `below ${feeBefore} TRX`);
  }

  @Step("Wait for the rent payment signature screen")
  async waitForRentSignature() {
    await this.sponsoredRentSignaturePrompt.waitVisible();
  }

  @Step("Verify the energy delivery wait is shown")
  async expectSponsoredPolling() {
    await this.sponsoredPolling.waitVisible();
  }

  @Step("Verify the sponsored send failed: {{{0}}}")
  async expectSponsoredFailure(message: string) {
    await this.sponsoredFailure.waitVisible();
    await this.sponsoredFailureMessageShowing(message).waitVisible();
  }

  // After a refused upload the app waits 30 seconds for the payment on chain before it gives up.
  @Step("Verify the rent payment could not be confirmed")
  async expectPaymentUnconfirmed() {
    await this.sponsoredFailure.waitVisible(TIMEOUT.xxxxlarge);
    await this.sponsoredFailureMessageShowing(
      "We couldn't confirm your payment to Tronify yet",
    ).waitVisible();
  }

  // The app waits two minutes for the energy before it gives up.
  @Step("Verify the paid rent's energy did not arrive in time")
  async expectEnergyNotDelivered() {
    await this.sponsoredFailure.waitVisible(TIMEOUT.xxxxlarge);
    await this.sponsoredFailureMessageShowing(
      "We couldn't confirm that the energy arrived.",
    ).waitVisible();
  }

  @Step("Verify Retry is offered as {{{0}}}, with no banner blocking it")
  async expectRetryOffered(label: string) {
    await this.sponsoredFailureRetryShowing(label).waitVisible();
    await this.retryBlockedBanner.waitNotVisible();
  }

  @Step("Cancel the failed sponsored send")
  async cancelSponsoredFailure() {
    await this.sponsoredFailureCancel.tap();
    await this.sponsoredFailure.waitNotVisible();
    await this.amountInput.waitNotVisible();
  }

  @Step("Wait for signature screen or device action loader")
  async waitForSignature() {
    await this.signaturePrompt.waitVisible();
  }

  @Step("Clear the recipient input (stay on recipient step)")
  async clearRecipientNewFlow() {
    await this.recipientInput.clearText();
  }

  @Step("Send to the matched recipient")
  async tapRecipientCardSend() {
    await this.recipientCardSend.tap();
  }

  @Step("Select contact {{{0}}} from the recipient search results")
  async selectContactFromSearchResults(contactId: string) {
    await this.contactCompactRow(contactId).tap();
  }

  @Step("Select address {{{0}}} from the contact address picker")
  async selectContactAddress(addressId: string) {
    await this.contactAddressPicker.waitFullyVisible();
    await this.contactAddressRow(addressId).tap();
  }

  @Step("Expect the matched recipient card for contact: {{{0}}}")
  async expectMatchedContactCard(contactName: string) {
    await this.recipientCardAvatar.waitVisible();
    await this.recipientCardTitle.waitVisible();
    await this.recipientCardTitle.expectText(contactName);
  }

  @Step("Expect the Add contact action to be enabled")
  async expectAddContactEnabled() {
    await this.recipientCardAddContact.expectEnabled();
  }

  @Step("Expect the amount step recipient is contact: {{{0}}}")
  async expectAmountStepContact(contactName: string) {
    await this.recipientContactName.waitVisible();
    await this.recipientContactName.expectText(contactName);
  }

  @Step("Wait for the success confirmation screen")
  async waitForSuccessConfirmation() {
    await this.successConfirmation.waitVisible();
  }

  @Step("Wait for and tap success confirmation screen")
  async tapViewTransaction() {
    await this.successViewTransaction.tap();
  }
}
