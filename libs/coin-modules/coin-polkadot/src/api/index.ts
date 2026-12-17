import { rejectBalanceOptions } from "@ledgerhq/coin-module-framework/api/getBalance/rejectBalanceOptions";
import type {
  Balance,
  BalanceOptions,
  BroadcastConfig,
  CoinModuleImpl,
  CraftedTransaction,
  FeeEstimation,
  ListOperationsOptions,
  Operation,
  Page,
  TransactionIntent,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/index";
import { craftTransactionData } from "@ledgerhq/coin-module-framework/logic/craftTransactionData";
import { hexToU8a } from "@polkadot/util";
import type { PolkadotCoinConfig, PolkadotContext } from "../config";
import { POLKADOT_NULL_ADDRESS } from "../constants";
import {
  broadcast,
  craftTransaction,
  type CreateExtrinsicArg,
  defaultExtrinsicArg,
  estimateFees,
  getBalance,
  getBlock,
  getBlockInfo,
  lastBlock,
  listOperations,
  parseCraftedTransaction,
  resolveSignPayload,
  serializeCraftedTransaction,
  signExtrinsic,
  validateIntent,
} from "../logic";
import { validateAddress } from "../logic/validateAddress";
import polkadotAPI from "../network";

function assertNativeTransfer(intent: TransactionIntent): void {
  if (intent.intentType !== "transaction" || intent.asset.type !== "native") {
    throw new Error("only native transfers are supported");
  }
}

function toExtrinsicArg(intent: TransactionIntent, forEstimation: boolean): CreateExtrinsicArg {
  assertNativeTransfer(intent);
  const amount = forEstimation && intent.amount < 0n ? 0n : intent.amount;
  const recipient = forEstimation ? POLKADOT_NULL_ADDRESS : intent.recipient;
  return { ...defaultExtrinsicArg(amount, recipient), useAllAmount: intent.useAllAmount };
}

async function nextSequence(
  config: PolkadotCoinConfig,
  currencyId: string,
  address: string,
): Promise<bigint> {
  return BigInt((await polkadotAPI.getBalances(config, address, currencyId)).nonce);
}

async function resolveNonce(
  config: PolkadotCoinConfig,
  currencyId: string,
  intent: TransactionIntent,
): Promise<number> {
  return Number(intent.sequence ?? (await nextSequence(config, currencyId, intent.sender)));
}

export function createApi(currencyId: string) {
  return {
    broadcast: async (
      context: PolkadotContext,
      transaction: string,
      _options?: { broadcastConfig?: BroadcastConfig },
    ) => {
      const config = await context.config();
      return broadcast(config, transaction, currencyId);
    },
    combine: async (
      context: PolkadotContext,
      tx: string,
      signatures: string[],
      _options?: { pubkey?: string },
    ): Promise<string> => {
      if (signatures.length !== 1 || !signatures[0]) {
        throw new Error("combine expects exactly one signature");
      }
      const config = await context.config();
      const { unsigned } = parseCraftedTransaction(tx);
      const { registry } = await polkadotAPI.getRegistry(config, currencyId);
      return signExtrinsic(unsigned, hexToU8a(signatures[0]), registry);
    },
    craftTransaction: (context, transactionIntent, options?) =>
      craft(context, currencyId, transactionIntent, options?.customFees),
    estimateFees: (context, transactionIntent, _options?) =>
      estimate(context, currencyId, transactionIntent),
    getBalance: async (context: PolkadotContext, address: string, options?: BalanceOptions) => {
      const config = await context.config();
      return rejectBalanceOptions(() => getBalance(config, address, currencyId), options);
    },
    getBlock: async (context, height) => {
      const config = await context.config();
      return getBlock(config, height);
    },
    getBlockInfo: async (context, height) => {
      const config = await context.config();
      return getBlockInfo(config, height);
    },
    getNextSequence: async (context: PolkadotContext, address: string): Promise<bigint> =>
      nextSequence(await context.config(), currencyId, address),
    lastBlock: async context => {
      const config = await context.config();
      return lastBlock(config);
    },
    listOperations: (context, address, options) => operations(context, address, options),
    validateAddress: async (context, address) => validateAddress(await context.config(), address),
    validateIntent: async (
      context: PolkadotContext,
      transactionIntent: TransactionIntent,
      balances: Balance[],
      options?: { customFees?: FeeEstimation },
    ): Promise<TransactionValidation> => {
      assertNativeTransfer(transactionIntent);
      const estimatedFees =
        options?.customFees?.value ??
        (await estimate(context, currencyId, transactionIntent)).value;
      return validateIntent(context, currencyId, transactionIntent, balances, estimatedFees);
    },
    craftTransactionData: (_context, intent) => craftTransactionData(intent),
  } satisfies CoinModuleImpl<PolkadotCoinConfig>;
}

async function craft(
  context: PolkadotContext,
  currencyId: string,
  transactionIntent: TransactionIntent,
  _customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const config = await context.config();
  const extrinsicArg = toExtrinsicArg(transactionIntent, false);
  const nonce = await resolveNonce(config, currencyId, transactionIntent);
  const coreTx = await craftTransaction(
    config,
    transactionIntent.sender,
    nonce,
    extrinsicArg,
    currencyId,
  );
  const { unsigned, payload, metadataBlob } = await resolveSignPayload(config, coreTx, currencyId);
  return {
    transaction: serializeCraftedTransaction(unsigned, payload, metadataBlob),
  };
}

async function estimate(
  context: PolkadotContext,
  currencyId: string,
  transactionIntent: TransactionIntent,
): Promise<FeeEstimation> {
  const config = await context.config();
  const extrinsicArg = toExtrinsicArg(transactionIntent, true);
  const nonce = await resolveNonce(config, currencyId, transactionIntent);
  const tx = await craftTransaction(
    config,
    transactionIntent.sender,
    nonce,
    extrinsicArg,
    currencyId,
  );
  const value = await estimateFees(config, tx, currencyId);
  return { value };
}

async function operations(
  context: PolkadotContext,
  address: string,
  { minHeight, cursor, limit }: ListOperationsOptions,
): Promise<Page<Operation>> {
  const config = await context.config();
  const [allSinceMinHeight] = await listOperations(context.logger, config, address, {
    startAt: minHeight,
  });
  const start = cursor === undefined ? 0 : allSinceMinHeight.findIndex(op => op.id === cursor) + 1;
  if (cursor !== undefined && start === 0) {
    throw new Error(`Unknown operations cursor: ${String(cursor)}`);
  }
  const items = limit
    ? allSinceMinHeight.slice(start, start + limit)
    : allSinceMinHeight.slice(start);
  const hasMore = start + items.length < allSinceMinHeight.length;
  return hasMore ? { items, next: items[items.length - 1].id } : { items };
}
