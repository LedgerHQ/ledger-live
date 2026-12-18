import type {
  Balance,
  TransactionIntent,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/types";
import { formatCurrencyUnit } from "@ledgerhq/coin-module-framework/currencies/index";
import {
  AmountRequired,
  InvalidAddress,
  InvalidAddressBecauseDestinationIsAlsoSource,
  NotEnoughBalance,
  NotEnoughBalanceBecauseDestinationNotCreated,
  RecipientRequired,
} from "@ledgerhq/ledger-wallet-framework/errors";
import type { PolkadotContext } from "../config";
import { PolkadotAllFundsWarning } from "../types";
import { isSameAccount } from "../common";
import polkadotAPI from "../network";
import { EXISTENTIAL_DEPOSIT, getFeesSafetyBuffer } from "../constants";
import { loadPolkadotCrypto } from "./polkadot-crypto";
import { validateAddress } from "./validateAddress";

function spendableFromBalances(balances: Balance[]): bigint {
  const native = balances.find(b => b.asset.type === "native");
  if (!native) return 0n;
  const available = native.value - (native.locked ?? 0n);
  return available > 0n ? available : 0n;
}

export async function validateIntent(
  context: PolkadotContext,
  currencyId: string,
  intent: TransactionIntent,
  balances: Balance[],
  fees: bigint,
): Promise<TransactionValidation> {
  await loadPolkadotCrypto();

  const config = await context.config();
  const spendableBalance = spendableFromBalances(balances);
  const requestedAmount = intent.useAllAmount ? spendableBalance - fees : intent.amount;
  const amount = requestedAmount < 0n ? 0n : requestedAmount;

  const errors: Record<string, Error> = {};
  const warnings: Record<string, Error> = {};

  if (!intent.recipient) {
    errors.recipient = new RecipientRequired("");
  } else if (isSameAccount(intent.sender, intent.recipient)) {
    errors.recipient = new InvalidAddressBecauseDestinationIsAlsoSource();
  } else if (!(await validateAddress(config, intent.recipient))) {
    errors.recipient = new InvalidAddress("", {
      currencyName: config.name,
    });
  }

  const totalSpent = amount + fees;
  if (amount <= 0n && !intent.useAllAmount) {
    errors.amount = new AmountRequired();
  }

  if (
    errors.amount?.name !== "AmountRequired" &&
    ((!intent.useAllAmount && spendableBalance === 0n) || totalSpent > spendableBalance)
  ) {
    errors.amount = new NotEnoughBalance();
  }

  const safetyBuffer = BigInt(getFeesSafetyBuffer(config).toFixed());
  const locked = balances.find(b => b.asset.type === "native")?.locked ?? 0n;
  if (
    errors.amount?.name !== "AmountRequired" &&
    locked > 0n &&
    (intent.useAllAmount || spendableBalance - totalSpent < safetyBuffer)
  ) {
    warnings.amount = new PolkadotAllFundsWarning();
  }

  const existentialDeposit = BigInt(EXISTENTIAL_DEPOSIT.toFixed());
  if (
    !errors.recipient &&
    amount < existentialDeposit &&
    (await polkadotAPI.isNewAccount(config, intent.recipient, currencyId))
  ) {
    errors.amount = new NotEnoughBalanceBecauseDestinationNotCreated("", {
      minimalAmount: formatCurrencyUnit(config.unit, EXISTENTIAL_DEPOSIT, {
        showCode: true,
      }),
    });
  }

  return {
    errors,
    warnings,
    estimatedFees: fees,
    amount,
    totalSpent,
  };
}
