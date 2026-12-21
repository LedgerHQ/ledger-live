import { rejectBalanceOptions } from "@ledgerhq/coin-module-framework/api/getBalance/rejectBalanceOptions";
import type {
  Balance,
  BalanceOptions,
  BroadcastConfig,
  CoinModuleImpl,
  FeeEstimation,
  MemoNotSupported,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/index";
import type { PolkadotCoinConfig, PolkadotContext } from "../config";
import {
  broadcast,
  combine,
  craftIntent,
  craftIntentData,
  estimateIntent,
  getBalance,
  getBlock,
  getBlockInfo,
  getNextSequence,
  lastBlock,
  listOperationsPage,
  validateIntentWithFees,
  type PolkadotIntent,
} from "../logic";
import { validateAddress } from "../logic/validateAddress";
import type { PolkadotTxData } from "../types";

export function createApi(currencyId: string) {
  return {
    broadcast: async (
      context: PolkadotContext,
      transaction: string,
      _options?: { broadcastConfig?: BroadcastConfig },
    ) => broadcast(await context.config(), transaction, currencyId),
    combine: async (
      context: PolkadotContext,
      tx: string,
      signatures: string[],
      _options?: { pubkey?: string },
    ): Promise<string> => combine(context, tx, signatures, currencyId),
    craftTransaction: (context, transactionIntent, options?) =>
      craftIntent(context, currencyId, transactionIntent, options?.customFees),
    estimateFees: (context, transactionIntent, _options?) =>
      estimateIntent(context, currencyId, transactionIntent),
    getBalance: async (context: PolkadotContext, address: string, options?: BalanceOptions) => {
      const config = await context.config();
      return rejectBalanceOptions(() => getBalance(config, address, currencyId), options);
    },
    getBlock: async (context, height) => getBlock(await context.config(), height),
    getBlockInfo: async (context, height) => getBlockInfo(await context.config(), height),
    getNextSequence: async (context: PolkadotContext, address: string): Promise<bigint> =>
      getNextSequence(await context.config(), currencyId, address),
    lastBlock: async context => lastBlock(await context.config()),
    listOperations: async (context, address, options) =>
      listOperationsPage(context.logger, await context.config(), address, options),
    validateAddress: async (context, address) => validateAddress(await context.config(), address),
    validateIntent: (
      context: PolkadotContext,
      transactionIntent: PolkadotIntent,
      balances: Balance[],
      options?: { customFees?: FeeEstimation },
    ): Promise<TransactionValidation> =>
      validateIntentWithFees(context, currencyId, transactionIntent, balances, options?.customFees),
    craftTransactionData: (_context, intent: PolkadotIntent): PolkadotTxData =>
      craftIntentData(intent),
  } satisfies CoinModuleImpl<PolkadotCoinConfig, MemoNotSupported, PolkadotTxData>;
}
