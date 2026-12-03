import { rejectBalanceOptions } from "@ledgerhq/coin-module-framework/api/getBalance/rejectBalanceOptions";
import type {
  AddressValidationCurrencyParameters,
  Balance,
  BalanceOptions,
  BlockInfo,
  CoinModuleImpl,
  CraftedTransaction,
  FeeEstimation,
  ListOperationsOptions,
  Operation,
  Page,
  TransactionValidation,
} from "@ledgerhq/coin-module-framework/api/index";
import { craftTransactionData } from "@ledgerhq/coin-module-framework/logic/craftTransactionData";
import { type IcpContext, type IcpCurrencyConfig } from "../config";
import { AccountIdentifier } from "../logic/accountIdentifier";
import { broadcast } from "../logic/broadcast";
import { combine } from "../logic/combine";
import { craftTransaction } from "../logic/craftTransaction";
import { estimateFees } from "../logic/estimateFees";
import { getBalance } from "../logic/getBalance";
import { getBlockInfo } from "../logic/getBlockInfo";
import type { IcpIntent, IcpTxData } from "../logic/intent";
import { lastBlock } from "../logic/lastBlock";
import { listOperations } from "../logic/listOperations";
import { validateIntentWithStakeAccount } from "../logic/validateIntent";
import { getBroadcastPolling, getGatewayUrl, getMaxTxQuery, getParams } from "../tuning";
import type { IcpMemo } from "../types";

// Kept for consumers that import the network client from this entry point.
export * from "../network/api";

// The claim-only retry for a stake transfer whose claim failed after the transfer settled. It is an
// unsigned update call, so it stays out of the read-only `call`.
export { refreshNeuronStake } from "../logic/stakeTransfer";

const hostOf = async (context: IcpContext): Promise<string> =>
  getGatewayUrl(await context.config());

// Runs a synchronous step as the Promise the contract expects, so a throw becomes a rejection.
const settle = <T>(step: () => T): Promise<T> => Promise.resolve().then(step);

// CoinModuleApi (Alpaca) factory for native ICP, alongside the account bridge. The gateway URL,
// fees, minimum stake, polling and page size come from the context's config; canister ids stay
// the mainnet ids.
//
// Checked against CoinModuleImpl with `satisfies` rather than annotated as it, so the precise shape
// survives and a caller sees exactly which methods exist.
//
// Omitted rather than stubbed, and why:
//   - `getStakes`, `getRewards` — an address does not identify its neurons. No unsigned governance
//                             call lists a principal's neurons; only a `list_neurons` request the
//                             device signs does, and that stays with the wiring.
//   - `getValidators`       — the NNS has no validators.
//   - `getBlock`            — reading a block together with all its transactions is not supported.
//   - `getNextSequence`     — the ledger has no account nonce; `created_at_time` deduplicates.
//                             The generic `signOperation` calls it when the intent has no
//                             `sequence`, so a generic send needs the transaction to carry a `nonce`.
//   - `craftRawTransaction` — the module accepts no externally-built transaction.
//   - `call`                — no read-only canister-call escape hatch is exposed.
//   - `register`            — no enrollment step.
// The consumer resolver applies `withDefaults`, which answers "not supported" for each of them.
// `getAccountInfo` is omitted too: `withDefaults` answers `{ type: "none" }`, as ICP accounts carry
// no extra metadata.
//
// Three kinds of intent are crafted:
//   - a native send: `intentType: "transaction"`, `type: "send"`;
//   - a neuron command: `intentType: "staking"`, `type` the command, the neuron id in `valAddress`,
//     the parameters in `data`;
//   - a stake transfer: `intentType: "staking"`, `type` `create_neuron` (the governance canister id
//     in `valAddress`) or `increase_stake` (the neuron id), the neuron's stake account as recipient
//     and its nonce in `data.stakeNonce`.
// The default intent mapping reads `mode`, which ICP transactions lack, so it produces neither. The
// wiring supplies them through the family mapping.
export function createApi() {
  return {
    lastBlock: async (context: IcpContext): Promise<BlockInfo> => lastBlock(await hostOf(context)),
    getBlockInfo: async (context: IcpContext, height: number): Promise<BlockInfo> =>
      getBlockInfo(await hostOf(context), height),
    getBalance: (
      context: IcpContext,
      address: string,
      options?: BalanceOptions,
    ): Promise<Balance[]> =>
      rejectBalanceOptions(
        async () => getBalance(await hostOf(context), address, context.logger),
        options,
      ),
    listOperations: async (
      context: IcpContext,
      address: string,
      options: ListOperationsOptions,
    ): Promise<Page<Operation>> => {
      const config = await context.config();
      return listOperations(getGatewayUrl(config), address, options, getMaxTxQuery(config));
    },
    craftTransaction: async (
      context: IcpContext,
      intent: IcpIntent,
      options?: { customFees?: FeeEstimation },
    ): Promise<CraftedTransaction> => {
      const params = getParams(await context.config());
      return craftTransaction(intent, params, options?.customFees);
    },
    estimateFees: async (context: IcpContext, intent: IcpIntent): Promise<FeeEstimation> =>
      estimateFees(intent, getParams(await context.config())),
    combine: (
      _context: IcpContext,
      tx: string,
      signature: string[],
      options?: { pubkey?: string },
    ): string => combine(tx, signature, options?.pubkey),
    broadcast: async (context: IcpContext, tx: string): Promise<string> => {
      const config = await context.config();
      return broadcast(getGatewayUrl(config), tx, getBroadcastPolling(config));
    },
    validateIntent: async (
      context: IcpContext,
      intent: IcpIntent,
      balances: Balance[],
      options?: { customFees?: FeeEstimation },
    ): Promise<TransactionValidation> => {
      const config = await context.config();
      return validateIntentWithStakeAccount(
        () => getGatewayUrl(config),
        intent,
        balances,
        getParams(config),
        options?.customFees,
      );
    },
    validateAddress: (
      _context: IcpContext,
      address: string,
      _parameters: Partial<AddressValidationCurrencyParameters>,
    ): Promise<boolean> => settle(() => AccountIdentifier.isValid(address)),
    craftTransactionData: (_context: IcpContext, intent: IcpIntent) => craftTransactionData(intent),
  } satisfies CoinModuleImpl<IcpCurrencyConfig, IcpMemo, IcpTxData>;
}

export default createApi;
