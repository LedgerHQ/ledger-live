import BigNumber from "bignumber.js";
import type { SolanaCoinConfig } from "@ledgerhq/coin-solana/config";
import { getChainAPI } from "@ledgerhq/coin-solana/network/index";
import { getStakeAccountMinimumBalanceForRentExemption } from "@ledgerhq/coin-solana/network/chain/web3";
import { chainConfigFrom } from "@ledgerhq/coin-solana/utils";
import type { Account, AccountBridge, TransactionCommon } from "@ledgerhq/types-live";
import { getPendingNativeSpent } from "../../bridge/generic-coin-framework/utils";
import { getCurrencyConfiguration } from "../../config";

type StakeLimitsBridge = Pick<AccountBridge<TransactionCommon>, "estimateMaxSpendable">;

export type SolanaStakeAmountInputs = {
  rent: BigNumber;
  spendableBalance: BigNumber;
  pendingDebits: BigNumber;
  maxSpendable: BigNumber;
};

type SolanaStakeLimitInputs = SolanaStakeAmountInputs & { minimumDelegation: BigNumber };

type SolanaStakeAmounts = {
  maxStakeable: BigNumber;
  feeReserve: BigNumber;
};

/**
 * `maxSpendable` is the generic bridge's send-max for a new stake account: spendable balance minus
 * pending debits, network fee and unstake reserve. coin-solana's validateIntent also requires the
 * stake account rent on top of an explicit amount, so the largest amount it accepts is that minus
 * the rent. Subtracting the rent here relies on `genericEstimateMaxSpendable` (#21839) leaving it in;
 * coin-solana's legacy estimateMaxSpendable took it off, but Solana no longer goes through it.
 */
export function computeSolanaStakeAmounts({
  rent,
  spendableBalance,
  pendingDebits,
  maxSpendable,
}: SolanaStakeAmountInputs): SolanaStakeAmounts {
  const maxStakeable = BigNumber.max(maxSpendable.minus(rent), 0);
  const feeReserve = BigNumber.max(
    spendableBalance.minus(pendingDebits).minus(rent).minus(maxStakeable),
    0,
  );
  return { maxStakeable, feeReserve };
}

type SolanaChainApi = ReturnType<typeof getChainAPI>;

function chainApiOf(account: Account): SolanaChainApi {
  const config = getCurrencyConfiguration<SolanaCoinConfig>(account.currency.id);
  return getChainAPI(chainConfigFrom(config));
}

async function readAmountInputs(
  account: Account,
  bridge: StakeLimitsBridge,
  transaction: TransactionCommon,
  api: SolanaChainApi,
): Promise<SolanaStakeAmountInputs> {
  const [rent, maxSpendable] = await Promise.all([
    getStakeAccountMinimumBalanceForRentExemption(api),
    bridge.estimateMaxSpendable({ account, transaction }),
  ]);
  return {
    rent: new BigNumber(rent.toString()),
    spendableBalance: account.spendableBalance,
    pendingDebits: getPendingNativeSpent(account.pendingOperations ?? []),
    maxSpendable,
  };
}

export function readSolanaStakeAmountInputs(
  account: Account,
  bridge: StakeLimitsBridge,
  transaction: TransactionCommon,
): Promise<SolanaStakeAmountInputs> {
  return readAmountInputs(account, bridge, transaction, chainApiOf(account));
}

export async function readSolanaStakeLimitInputs(
  account: Account,
  bridge: StakeLimitsBridge,
  transaction: TransactionCommon,
): Promise<SolanaStakeLimitInputs> {
  const api = chainApiOf(account);
  const [minimumDelegation, amountInputs] = await Promise.all([
    api.getStakeMinimumDelegation(),
    readAmountInputs(account, bridge, transaction, api),
  ]);
  return { ...amountInputs, minimumDelegation: new BigNumber(minimumDelegation.toString()) };
}
