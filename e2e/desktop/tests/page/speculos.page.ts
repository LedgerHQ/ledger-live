import type { Page } from "@playwright/test";
import { AppPage } from "tests/page/abstractClasses";
import { step } from "tests/misc/reporters/step";
import type { PageLogCollector } from "tests/utils/pageLogCollector";
import {
  activateLedgerSync,
  rejectLedgerSync,
  expectValidAddressDevice,
  signSendTransaction,
  signDelegationTransaction,
  acceptPerpsDeposit,
  verifyAmountsAndAcceptSwap,
  verifyAmountsAndAcceptSwapForDifferentSeed,
  verifyAmountsAndRejectSwap,
  activateExpertMode,
  removeMemberLedgerSync,
  exportUfvk,
  shareViewKey,
  approveToken,
  signTypedMessage as signTypedMessageDevice,
  signHyperliquidMessage as signHyperliquidMessageDevice,
  acceptEnableTransactionCheck as acceptEnableTransactionCheckDevice,
  confirmContactAction,
  waitForAppReady,
  enableBlindSigningOnNanoS,
  resetSpeculosEvents,
  waitForSendReviewTransaction,
  type PerpsDepositReview,
} from "@ledgerhq/live-e2e-shared/speculos";
import { signTronRentPayment } from "@ledgerhq/live-e2e-shared/families/tronSponsored";
import { sendZcashShielded } from "@ledgerhq/live-e2e-shared/families/bitcoin";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { AppInfos } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import { Transaction } from "@ledgerhq/live-e2e-shared/models/Transaction";
import { Delegate } from "@ledgerhq/live-e2e-shared/models/Delegate";

import { Swap } from "@ledgerhq/live-e2e-shared/models/Swap";

type SignTronRentPaymentOptions = {
  amount: string;
  payee: string;
};

type AcceptSwapForDifferentSeedOptions = {
  swap: Swap;
  amount: string;
  errorMessage: string | null;
};

function formatSwapScenario(swap: Swap, amount: string): string {
  const from = swap.accountToDebit.currency.name;
  const to = swap.accountToCredit.currency.name;
  const provider = swap.provider?.uiName ?? "unknown";
  return `${from} → ${to} | amount ${amount} | provider ${provider}`;
}

export class SpeculosPage extends AppPage {
  constructor(
    page: Page,
    private readonly webviewCollector?: PageLogCollector,
  ) {
    super(page);
  }

  /**
   * Once the swap live app logs a failed swap initialization, Ledger Wallet never sends the
   * transaction, so the device stays on the Exchange app's idle screen: stop waiting for the review.
   */
  private readonly swapInitFailed = (): string | null =>
    this.webviewCollector?.getSwapInitFailure() ?? null;

  @step("Verify receive address correctness on device")
  async expectValidAddressDevice(account: Account, addressDisplayed: string) {
    await expectValidAddressDevice(account, addressDisplayed);
  }

  @step("Remove member from Ledger Sync")
  async removeMemberFromLedgerSync() {
    await removeMemberLedgerSync();
  }

  @step("Activate Ledger Sync")
  async activateLedgerSync() {
    await activateLedgerSync();
  }

  @step("Refuse Ledger Sync on device")
  async rejectLedgerSync() {
    await rejectLedgerSync();
  }

  @step("Sign Send Transaction")
  async signSendTransaction(tx: Transaction) {
    await signSendTransaction(tx);
  }

  @step("Sign Zcash shielded Send Transaction")
  async signZcashShieldedSend(tx: Transaction, recipientAddress: string) {
    await sendZcashShielded(tx, recipientAddress);
  }

  @step("Wait for the device to show the transaction review")
  async waitForSendReview(tx: Transaction) {
    await waitForSendReviewTransaction(tx);
  }

  @step("Sign the Tronify rent payment of $0.amount USDT to $0.payee")
  async signTronRentPayment(options: SignTronRentPaymentOptions) {
    const { amount, payee } = options;
    await signTronRentPayment(amount, payee);
  }

  @step("Clear the device screen events")
  async resetSpeculosEvents() {
    await resetSpeculosEvents();
  }

  @step("Sign Delegation Transaction")
  async signDelegationTransaction(delegatingAccount: Delegate) {
    await signDelegationTransaction(delegatingAccount);
  }

  @step("Verify amounts and accept swap")
  async verifyAmountsAndAcceptSwap(swap: Swap, amount: string) {
    const scenario = formatSwapScenario(swap, amount);
    try {
      await verifyAmountsAndAcceptSwap(swap, amount, { giveUpWhen: this.swapInitFailed });
    } catch (error) {
      if (error instanceof Error) error.message += `\n↳ Swap scenario: ${scenario}`;
      throw error;
    }
  }

  @step("Accept the Perps deposit on the device")
  async acceptPerpsDeposit(review: PerpsDepositReview) {
    await acceptPerpsDeposit(review);
  }

  @step("Verify amounts and accept swap for different seed")
  async verifyAmountsAndAcceptSwapForDifferentSeed(options: AcceptSwapForDifferentSeedOptions) {
    const { swap, amount, errorMessage } = options;
    await verifyAmountsAndAcceptSwapForDifferentSeed(swap, amount, errorMessage, {
      giveUpWhen: this.swapInitFailed,
    });
  }

  @step("Verify amounts and reject swap")
  async verifyAmountsAndRejectSwap(swap: Swap, amount: string) {
    await verifyAmountsAndRejectSwap(swap, amount, { giveUpWhen: this.swapInitFailed });
  }

  @step("Activate expert mode")
  async activateExpertMode() {
    await activateExpertMode();
  }

  @step("Export UFVK")
  async exportUfvk(account: Account) {
    await exportUfvk(account);
  }

  @step("Wait for the device to return to its app-ready screen")
  async waitForAppReady(speculosApp: AppInfos) {
    await waitForAppReady(speculosApp);
  }

  @step("Share view key")
  async shareViewKey() {
    await shareViewKey();
  }

  @step("Enable blind signing if the device is a Nano S")
  async enableBlindSigningOnNanoS() {
    await enableBlindSigningOnNanoS();
  }

  @step("Sign token approval on device")
  async signTokenApproval() {
    await approveToken();
  }

  @step("Sign EVM contract transaction")
  async signEvmContractTransaction() {
    await approveToken();
  }

  @step("Sign typed message on device")
  async signTypedMessage() {
    await signTypedMessageDevice();
  }

  @step("Sign the Hyperliquid message on device")
  async signHyperliquidMessage() {
    await signHyperliquidMessageDevice();
  }

  @step("Check and accept if available enable transaction check")
  async acceptEnableTransactionCheck() {
    await acceptEnableTransactionCheckDevice();
  }

  @step("Confirm the contact action on device")
  async confirmContactAction() {
    await confirmContactAction();
  }
}
