import { rejectBalanceOptions } from "@ledgerhq/coin-module-framework/api/getBalance/rejectBalanceOptions";
import {
  CoinModuleImpl,
  BalanceOptions,
  CraftedTransaction,
  FeeEstimation,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import { craftTransactionData } from "@ledgerhq/coin-module-framework/logic/craftTransactionData";
import { validateAddress } from "../bridge/validateAddress";
import { resolveContext, type SuiCoinConfig, type SuiResolvedContext } from "../config";
import {
  broadcast,
  combine,
  craftTransaction,
  estimateFees,
  getBalance,
  getBlock,
  getBlockInfo,
  getRewards,
  getStakes,
  lastBlock,
  getValidators as logicGetValidators,
  listOperations as logicListOperations,
} from "../logic";

// In the {@link SuiContext}-based API (ADR-019) each method resolves its coin configuration from
// `context.config()` and threads it, with the logger, explicitly (as the required first argument)
// into the network/logic layers (`network/sdk.ts`), which derive the chain from `config.node`.
// Checked against CoinModuleImpl with `satisfies` rather than annotated as it, so the precise shape
// survives and a caller sees exactly which methods exist.
//
// Omitted rather than stubbed: `call`, `register`, `craftRawTransaction`, `validateIntent` and
// `getNextSequence`. The consumer resolver applies `withDefaults`, which answers "not supported".
export function createApi() {
  return {
    broadcast: async (context, tx, _options?) => {
      const ctx = await resolveContext(context);
      return broadcast(ctx, tx);
    },
    combine: (_context, tx, signature, _options?) => combine(tx, signature),
    craftTransaction: async (context, transactionIntent, _options?) => {
      const ctx = await resolveContext(context);
      return craft(ctx, transactionIntent);
    },
    estimateFees: async (context, transactionIntent, _options?) => {
      const ctx = await resolveContext(context);
      return estimate(ctx, transactionIntent);
    },
    getBalance: async (context, address, options?: BalanceOptions) => {
      const ctx = await resolveContext(context);
      return rejectBalanceOptions(() => getBalance(ctx, address), options);
    },
    lastBlock: async context => {
      const ctx = await resolveContext(context);
      return lastBlock(ctx);
    },
    getBlock: async (context, height) => {
      const ctx = await resolveContext(context);
      return getBlock(ctx, height);
    },
    getBlockInfo: async (context, height) => {
      const ctx = await resolveContext(context);
      return getBlockInfo(ctx, height);
    },
    listOperations: async (context, address, options) => {
      const ctx = await resolveContext(context);
      return logicListOperations(ctx, address, options);
    },
    getStakes: async (context, address, options?) => {
      const ctx = await resolveContext(context);
      return getStakes(ctx, address, options?.cursor);
    },
    getRewards: async (_context, address, options?) => {
      return getRewards(address, options?.cursor);
    },
    getValidators: async (context, options?) => {
      const ctx = await resolveContext(context);
      return logicGetValidators(ctx, options?.cursor);
    },
    validateAddress: (_context, address, parameters) => validateAddress(address, parameters),
    craftTransactionData: (_context, intent) => craftTransactionData(intent),
  } satisfies CoinModuleImpl<SuiCoinConfig>;
}

async function craft(
  ctx: SuiResolvedContext,
  transactionIntent: TransactionIntent,
): Promise<CraftedTransaction> {
  const { unsigned, objects, resolution } = await craftTransaction(
    ctx,
    transactionIntent,
    true,
    undefined,
  );

  return {
    transaction: Buffer.from(unsigned).toString("hex"),
    details: {
      objects: objects?.map(obj => Buffer.from(obj).toString("hex")),
      ...(resolution
        ? {
            resolution: Buffer.from(JSON.stringify(resolution)).toString("hex"),
          }
        : {}),
    },
  };
}

async function estimate(
  ctx: SuiResolvedContext,
  transactionIntent: TransactionIntent,
): Promise<FeeEstimation> {
  // The framework's FeeEstimation is the positive gas reservation (budget); the net dry-run `fees`
  // can be negative on a storage rebate, which this contract does not expect. The bridge path uses
  // the accurate `fees` for the optimistic-op value instead.
  const { gasBudget } = await estimateFees(ctx, transactionIntent);
  return { value: gasBudget };
}
