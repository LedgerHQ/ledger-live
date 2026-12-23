import { Step } from "jest-allure2-reporter/api";
import {
  activateContractData,
  enableBlindSigning,
  enableBlindSigningOnNanoS,
  goToSettings,
  activateExpertMode,
  expectValidAddressDevice,
  signDelegationTransaction,
  signSendTransaction,
  verifyAmountsAndAcceptSwap,
  verifyAmountsAndAcceptSwapForDifferentSeed,
  verifyAmountsAndRejectSwap,
  approveToken,
  approveContractTransaction,
  signTypedMessage as signTypedMessageDevice,
  acceptEnableTransactionCheck as acceptEnableTransactionCheckDevice,
  acceptBlindSigningWarning as acceptBlindSigningWarningDevice,
  shareViewKey,
  confirmContactAction as confirmContactActionDevice,
  resetSpeculosEvents,
  acceptPerpsDeposit,
  signHyperliquidMessage,
  type PerpsDepositReview,
} from "@ledgerhq/live-e2e-shared/speculos";
import { signTronRentPayment } from "@ledgerhq/live-e2e-shared/families/tronSponsored";
import { relaunchSpeculos, setExchangeDependencies } from "@e2e/utils/speculosUtils";
import { TransactionType } from "@ledgerhq/live-e2e-shared/models/Transaction";
import { DelegateType } from "@ledgerhq/live-e2e-shared/models/Delegate";
import { Account, AccountType } from "@ledgerhq/live-e2e-shared/enum/Account";
import { SwapType, Swap } from "@ledgerhq/live-e2e-shared/models/Swap";

export type AcceptSwapForDifferentSeedOptions = {
  swap: SwapType;
  amount: string;
  errorMessage: string | null;
};

type SignTronRentPaymentOptions = {
  amount: string;
  payee: string;
};

function isSwap(value: SwapType | Account): value is SwapType {
  return value instanceof Swap;
}

export default class SpeculosPage {
  @Step("Verify receive address correctness on device {{{1}}}")
  async expectValidAddressDevice(account: AccountType, addressDisplayed: string) {
    await expectValidAddressDevice(account, addressDisplayed);
  }

  @Step("Sign Send Transaction on Speculos {{{0.amount}}}")
  async signSendTransaction(tx: TransactionType) {
    await signSendTransaction(tx);
  }

  @Step("Sign the Tronify rent payment of {{{0.amount}}} USDT to {{{0.payee}}}")
  async signTronRentPayment(options: SignTronRentPaymentOptions) {
    const { amount, payee } = options;
    await signTronRentPayment(amount, payee);
  }

  @Step("Relaunch Speculos with the {{{0}}} app")
  async relaunch(appName: string) {
    return relaunchSpeculos(appName);
  }

  @Step("Accept the Perps deposit on Speculos")
  async acceptPerpsDeposit(review: PerpsDepositReview) {
    await acceptPerpsDeposit(review);
  }

  @Step("Sign the Hyperliquid message on Speculos")
  async signHyperliquidMessage() {
    await signHyperliquidMessage();
  }

  @Step("Clear the device screen events")
  async resetSpeculosEvents() {
    await resetSpeculosEvents(Number(process.env.SPECULOS_API_PORT));
  }

  @Step("Sign Delegation Transaction on Speculos {{{0.amount}}} to {{{0.provider}}}")
  async signDelegationTransaction(delegation: DelegateType) {
    await signDelegationTransaction(delegation);
  }

  @Step("Activate contract data on Speculos")
  async activateContractData() {
    await activateContractData();
  }

  @Step("Enable blind signing on Speculos")
  async enableBlindSigning() {
    await enableBlindSigning();
  }

  @Step("Enable blind signing if the device is a Nano S")
  async enableBlindSigningOnNanoS() {
    await enableBlindSigningOnNanoS();
  }

  @Step("Accept the blind-signing risk warning on Speculos")
  async acceptBlindSigningWarning() {
    await acceptBlindSigningWarningDevice();
  }

  @Step("Go to settings on Speculos")
  async goToSettings() {
    await goToSettings();
  }

  @Step("Activate export mode on Speculos")
  async activateExpertMode() {
    await activateExpertMode();
  }

  @Step("Verify amounts and accept swap {{{1}}}")
  async verifyAmountsAndAcceptSwap(swap: SwapType, amount: string) {
    await verifyAmountsAndAcceptSwap(swap, amount);
  }

  @Step("Verify amounts {{{0.amount}}} and accept swap for different seed")
  async verifyAmountsAndAcceptSwapForDifferentSeed(options: AcceptSwapForDifferentSeedOptions) {
    const { swap, amount, errorMessage } = options;
    await verifyAmountsAndAcceptSwapForDifferentSeed(swap, amount, errorMessage);
  }

  @Step("Verify amounts and reject swap {{{1}}}")
  async verifyAmountsAndRejectSwap(swap: SwapType, amount: string) {
    await verifyAmountsAndRejectSwap(swap, amount);
  }

  @Step("Sign token approval on device")
  async signTokenApproval() {
    await approveToken();
  }

  @Step("Sign EVM contract transaction on device")
  async signEvmContractTransaction() {
    await approveContractTransaction();
  }

  @Step("Sign typed message on device")
  async signTypedMessage() {
    await signTypedMessageDevice();
  }

  @Step("Check and accept if available enable transaction check")
  async acceptEnableTransactionCheck() {
    await acceptEnableTransactionCheckDevice();
  }

  @Step("Confirm view key sharing on device")
  async shareViewKey() {
    await shareViewKey();
  }

  @Step("Confirm contact action on Speculos")
  async confirmContactAction() {
    await confirmContactActionDevice();
  }

  async setExchangeDependencies(swapOrFromAccount: SwapType | Account, toAccount?: Account) {
    let accounts: Account[];
    if (isSwap(swapOrFromAccount)) {
      accounts = [swapOrFromAccount.accountToDebit, swapOrFromAccount.accountToCredit];
    } else {
      accounts = toAccount ? [swapOrFromAccount, toAccount] : [swapOrFromAccount];
    }

    setExchangeDependencies(
      accounts.map(acc => ({
        name: acc.currency.speculosApp.name.replaceAll(" ", "_"),
      })),
    );
  }
}
