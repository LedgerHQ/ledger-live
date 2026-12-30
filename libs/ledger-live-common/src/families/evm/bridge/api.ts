import type { AssetInfo, BalanceOptions, Stake } from "@ledgerhq/coin-module-framework/api/types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";
import type {
  AccountReadiness,
  Operation as LiveOperation,
  StakingRedelegation,
  StakingResources,
} from "@ledgerhq/types-live";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { InvalidTransactionError } from "@ledgerhq/ledger-wallet-framework/errors";
import eip55 from "eip55";
import BigNumber from "bignumber.js";
import { ethers } from "ethers";
import {
  fetchRedelegations,
  buildRedelegationsFromOps,
  isSeiAccountUnassociated,
} from "@ledgerhq/coin-evm/staking";
import { getNodeApi } from "@ledgerhq/coin-evm/network";
import { getNextSequence } from "@ledgerhq/coin-evm/logic";
import { CHAIN_ID, type ChainId, type EvmConfigInfo } from "@ledgerhq/coin-evm/config";
import { getCurrencyConfiguration } from "../../../config";
import { buildContext } from "../../../bridge/generic-coin-framework/api/context";
import { byCurrencyId, getStakingContract } from "../staking/logic";
import { probeExplorerReadiness } from "../explorerProbe";

export async function getTokenFromAsset(
  currency: CryptoCurrency,
  asset: AssetInfo,
): Promise<TokenCurrency | undefined> {
  const result =
    "assetReference" in asset && typeof asset.assetReference === "string"
      ? await getCryptoAssetsStore().findTokenByAddressInCurrency(asset.assetReference, currency.id)
      : undefined;
  return result;
}

export function getAssetFromToken(
  currency: CryptoCurrency,
  token: TokenCurrency,
  owner: string,
): AssetInfo {
  if (token.parentCurrencyId !== currency.id) {
    throw new Error(`'${token.id}' is not a valid token for '${currency.id}'`);
  }

  return {
    type: token.tokenType,
    assetReference: eip55.encode(token.contractAddress),
    assetOwner: owner,
  };
}

export function computeIntentType(transaction: Record<string, unknown>): string {
  if (typeof transaction.mode !== "string") {
    throw new Error(`Unsupported transaction mode: ${transaction.mode}`);
  }

  if (["send-legacy", "send-eip1559"].includes(transaction.mode)) {
    return transaction.mode;
  }

  if (
    ["delegate", "redelegate", "undelegate", "claimReward", "compoundReward", "withdraw"].includes(
      transaction.mode,
    )
  ) {
    return transaction.type === 2 ? "staking-eip1559" : "staking-legacy";
  }

  if (transaction.mode === "send") {
    return transaction.type === 2 ? "send-eip1559" : "send-legacy";
  }

  throw new Error(`Unsupported transaction mode: '${transaction.mode}'`);
}

function getBalanceOptions(currency: CryptoCurrency): BalanceOptions {
  return {
    includeAssets: async (assetInfo: AssetInfo) => {
      if (assetInfo.type === "native") {
        return true;
      }

      const tokenCurrency = await getTokenFromAsset(currency, assetInfo);
      return tokenCurrency !== undefined;
    },
  };
}

async function enrichStakingResources(
  currency: CryptoCurrency,
  address: string,
  operations: LiveOperation[],
  stakingResources: StakingResources,
): Promise<StakingResources> {
  // Fetch redelegations from the Cosmos REST API (may return empty for
  // EVM-precompile-originated redelegations on chains like Sei).
  const evmCtx = buildContext<EvmConfigInfo>(currency.id);
  const config = await evmCtx.config();
  const apiRedelegations = await fetchRedelegations(config, address, evmCtx.logger).catch(() => []);

  // Reconstruct active redelegations from the REDELEGATE operation history by
  // decoding the ABI-encoded calldata fetched directly from the RPC node.
  const opsRedelegations = await buildRedelegationsFromOps(config, operations, evmCtx.logger);

  // Merge both sources, deduplicating by (src, dst) validator pair.
  const key = (r: StakingRedelegation) => `${r.validatorSrcAddress}|${r.validatorDstAddress}`;
  const existing = new Set(apiRedelegations.map(key));
  const merged: StakingRedelegation[] = [
    ...apiRedelegations,
    ...opsRedelegations.filter(r => !existing.has(key(r))),
  ];

  return { ...stakingResources, redelegations: merged };
}

async function getOperationStatus(
  currency: CryptoCurrency,
  op: LiveOperation,
): Promise<LiveOperation | null> {
  try {
    const evmCtx = buildContext<EvmConfigInfo>(currency.id);
    const config = await evmCtx.config();
    const nodeApi = getNodeApi(config, evmCtx.logger);
    const { blockHeight, blockHash, nonce, gasPrice, gasUsed, value } =
      await nodeApi.getTransaction(op.hash);

    if (!blockHeight) {
      throw new Error("getOperationStatus: Transaction has no block");
    }

    const { timestamp } = await nodeApi.getBlockByHeight(blockHeight);
    const date = new Date(timestamp);
    const fee = new BigNumber(gasPrice).multipliedBy(gasUsed);
    const transactionSequenceNumber =
      nonce === undefined ? op.transactionSequenceNumber : new BigNumber(nonce);

    return {
      ...op,
      transactionSequenceNumber,
      blockHash,
      blockHeight,
      date,
      fee,
      value: new BigNumber(value.toString()).plus(fee),
      subOperations: op.subOperations?.map(subOp => ({
        ...subOp,
        transactionSequenceNumber,
        blockHash,
        blockHeight,
        date,
      })),
    } as LiveOperation;
  } catch {
    return null;
  }
}

export async function refreshOperations(
  currency: CryptoCurrency,
  operations: LiveOperation[],
): Promise<LiveOperation[]> {
  const refreshedOperationsOrNull = await Promise.all(
    operations.map(op => getOperationStatus(currency, op)),
  );

  return refreshedOperationsOrNull.filter((op): op is LiveOperation => !!op);
}

type AccountReadinessFn = (currency: CryptoCurrency, address: string) => Promise<AccountReadiness>;

/**
 * A Sei account can only transact (swap included) once its EVM (0x) address is
 * associated on-chain with its Cosmos (sei1) address.
 */
const getSeiAccountReadiness: AccountReadinessFn = async (currency, address) => {
  const config = getCurrencyConfiguration<EvmConfigInfo>(currency.id);
  const unassociated = await isSeiAccountUnassociated(config, address);
  return unassociated ? { ready: false, reason: "activationRequired" } : { ready: true };
};

type CurrencyReadinessFn = (currency: CryptoCurrency) => Promise<AccountReadiness>;

/** Readiness that is the same for every address, so it can be read before any account exists. */
const regionReadinessByChainId = new Map<ChainId, CurrencyReadinessFn>([
  [CHAIN_ID.ADI, probeExplorerReadiness],
]);

export const getCurrencyRegionReadiness = byCurrencyId(
  (chainId: ChainId) => regionReadinessByChainId.get(chainId),
  undefined,
);

const accountReadinessByChainId = new Map<ChainId, AccountReadinessFn>([
  [CHAIN_ID.SEI_EVM, getSeiAccountReadiness],
  ...[...regionReadinessByChainId].map(([chainId, readiness]): [ChainId, AccountReadinessFn] => [
    chainId,
    currency => readiness(currency),
  ]),
]);

const getAccountReadinessFn = byCurrencyId(
  (chainId: ChainId) => accountReadinessByChainId.get(chainId),
  undefined,
);

const chainIdsSkippingReadsWhenRestricted = new Set<ChainId>([CHAIN_ID.ADI]);

const skipsReadsWhenRestrictedByChainId = byCurrencyId(
  (chainId: ChainId) => chainIdsSkippingReadsWhenRestricted.has(chainId),
  false,
);

/** A currency without a registered readiness is ready. */
export async function getAccountReadiness(
  currency: CryptoCurrency,
  address: string,
): Promise<AccountReadiness> {
  const readiness = getAccountReadinessFn(currency.id);
  return readiness ? readiness(currency, address) : { ready: true };
}

export async function validateTransaction(
  currency: CryptoCurrency,
  { signature }: { signature: string },
): Promise<{ error: Error | undefined }> {
  const evmCtx = buildContext<EvmConfigInfo>(currency.id);
  const config = await evmCtx.config();
  const nodeApi = getNodeApi(config, evmCtx.logger);
  const transaction = ethers.Transaction.from(signature);

  if (transaction.hash) {
    try {
      const { hash, blockHeight = null } = await nodeApi.getTransaction(transaction.hash);
      if (blockHeight) {
        return { error: new InvalidTransactionError("transaction is already mined") };
      }
      if (hash) {
        return { error: new InvalidTransactionError("transaction is already known") };
      }
    } catch {
      // eslint-disable-next-line no-empty
    }
  }

  if (transaction.from) {
    const currentNonce = await getNextSequence(
      buildContext<EvmConfigInfo>(currency.id),
      transaction.from,
    );
    if (typeof transaction.nonce === "number") {
      const txNonce = BigInt(transaction.nonce);
      if (txNonce < currentNonce) {
        return {
          error: new InvalidTransactionError("nonce is too low"),
        };
      }
    }
  }

  return { error: undefined };
}

function collectsFeeInContract(currency: CryptoCurrency): boolean {
  try {
    const collectors = getCurrencyConfiguration<EvmConfigInfo>(currency.id).feeCollectorContracts;
    return (collectors?.length ?? 0) > 0;
  } catch {
    return false;
  }
}

export default function evmBridge(currency: CryptoCurrency): BridgeApi {
  const currencyRegionReadiness = getCurrencyRegionReadiness(currency.id);
  return {
    getTokenFromAsset: async (asset: AssetInfo) => getTokenFromAsset(currency, asset),
    getAssetFromToken: (token: TokenCurrency, owner: string) =>
      getAssetFromToken(currency, token, owner),
    computeIntentType: (transaction: Record<string, unknown>) => computeIntentType(transaction),
    balanceOptions: getBalanceOptions(currency),
    enrichStakingResources: (c, addr, ops, sr) => enrichStakingResources(c, addr, ops, sr),
    validateTransaction: (signature: string) => validateTransaction(currency, { signature }),
    // coin-evm `estimateFees` rejects a failed gas estimation (e.g. a token amount above the
    // balance) instead of returning a 0 gas limit: `validateIntent` names the cause.
    validatesRefusedEstimation: true,
    // coin-evm's `Stake.amount` is the deposit plus the pending rewards, which `pendingRewards`
    // reports apart for an active or activating stake: count the deposit alone for those.
    getDelegatedAmount: (stake: Stake) =>
      stake.state === "active" || stake.state === "activating"
        ? (stake.amountDeposited ?? stake.amount)
        : stake.amount,
    ...(getStakingContract(currency.id) ? { stakingSupported: true } : {}),
    // Sei (activation) and ADI (region) have a readiness; elsewhere it stays undefined (= ready).
    ...(getAccountReadinessFn(currency.id) ? { getAccountReadiness } : {}),
    ...(skipsReadsWhenRestrictedByChainId(currency.id) ? { skipsReadsWhenRestricted: true } : {}),
    ...(currencyRegionReadiness ? { getCurrencyRegionReadiness: currencyRegionReadiness } : {}),
    // Config comes from `getCurrencyConfiguration` (the live-common config source), available at
    // bridge-assembly time. Only expose refreshOperations
    // for explorer-less chains (e.g. core) — explorer-backed chains rely on the explorer's results.
    // Extra-safe: wrap throwing method in try / catch block
    // TODO: rely on `getTransactions` once https://ledgerhq.atlassian.net/browse/BACK-11373 is done
    // Bumped whenever the stored operations of a network that collects its fee in a contract (zkSync)
    // go stale, so they are rebuilt from scratch:
    // 1: a native send leaves out the fee another account, such as a paymaster, paid.
    ...(collectsFeeInContract(currency)
      ? { syncVersion: "1", excludesFeesPaidByOthers: true }
      : {}),
    ...(() => {
      try {
        return getCurrencyConfiguration<EvmConfigInfo>(currency.id).explorer?.type === "none"
          ? {
              refreshOperations: (operations: LiveOperation[]) =>
                refreshOperations(currency, operations),
            }
          : {};
      } catch {
        return {};
      }
    })(),
  };
}
