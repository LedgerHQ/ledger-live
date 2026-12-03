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
      const resolvedContext = await resolveContext(context);
      return broadcast(resolvedContext, tx);
    },
    combine: (_context, tx, signature, _options?) => combine(tx, signature),
    craftTransaction: async (context, transactionIntent, _options?) => {
      const resolvedContext = await resolveContext(context);
      return craft(resolvedContext, transactionIntent);
    },
    estimateFees: async (context, transactionIntent, _options?) => {
      const resolvedContext = await resolveContext(context);
      return estimate(resolvedContext, transactionIntent);
    },
    getBalance: async (context, address, options?: BalanceOptions) => {
      const resolvedContext = await resolveContext(context);
      return rejectBalanceOptions(() => getBalance(resolvedContext, address), options);
    },
    lastBlock: async context => {
      const resolvedContext = await resolveContext(context);
      return lastBlock(resolvedContext);
    },
    getBlock: async (context, height) => {
      const resolvedContext = await resolveContext(context);
      return getBlock(resolvedContext, height);
    },
    getBlockInfo: async (context, height) => {
      const resolvedContext = await resolveContext(context);
      return getBlockInfo(resolvedContext, height);
    },
    listOperations: async (context, address, options) => {
      const resolvedContext = await resolveContext(context);
      return logicListOperations(resolvedContext, address, options);
    },
    getStakes: async (context, address, options?) => {
      const resolvedContext = await resolveContext(context);
      return getStakes(resolvedContext, address, options?.cursor);
    },
    getRewards: async (_context, address, options?) => {
      return getRewards(address, options?.cursor);
    },
    getValidators: async (context, options?) => {
      const resolvedContext = await resolveContext(context);
      return logicGetValidators(resolvedContext, options?.cursor);
    },
    validateAddress: (_context, address, parameters) => validateAddress(address, parameters),
    craftTransactionData: (_context, intent) => craftTransactionData(intent),
  } satisfies CoinModuleImpl<SuiCoinConfig>;
}

async function craft(
  context: SuiResolvedContext,
  transactionIntent: TransactionIntent,
): Promise<CraftedTransaction> {
  const { unsigned, objects, resolution } = await craftTransaction(
    context,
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
  context: SuiResolvedContext,
  transactionIntent: TransactionIntent,
): Promise<FeeEstimation> {
  // The framework's FeeEstimation is the positive gas reservation (budget); the net dry-run `fees`
  // can be negative on a storage rebate, which this contract does not expect. The bridge path uses
  // the accurate `fees` for the optimistic-op value instead.
  const { gasBudget } = await estimateFees(context, transactionIntent);
  return { value: gasBudget };
}
