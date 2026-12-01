import type { CoinModuleImpl } from "@ledgerhq/coin-module-framework/api/index";
import type { ZcashCoinConfig, ZcashContext } from "../config";
import { broadcast } from "../logic/broadcast";
import { combine } from "../logic/combine";
import { craftTransaction } from "../logic/craftTransaction";
import { craftTransactionData } from "../logic/craftTransactionData";
import { estimateFees } from "../logic/estimateFees";
import { getNextSequence } from "../logic/getNextSequence";
import type { ZcashIntent, ZcashMemo, ZcashTxData } from "../logic/intent";
import { getBalance } from "../logic/getBalance";
import { getTransaction } from "../logic/getTransaction";
import { lastBlock } from "../logic/lastBlock";
import { listAddressTransactions } from "../logic/listAddressTransactions";
import { listOperations } from "../logic/listOperations";
import { deriveAddress } from "../logic/deriveAddress";
import {
  deriveShieldedAddress,
  getShieldedChainTip,
  scanShielded,
  type ScanShieldedRequest,
} from "../logic/scanShielded";
import { selectInputs, type UtxoCandidate } from "../logic/selectInputs";
import { isMatureAtHeight } from "../logic/spendability";
import { isValidZcashAddress } from "../logic/validateAddress";
import { validateIntent } from "../logic/validateIntent";
import {
  buildZcashAccountIntentData,
  extractCraftedInputs,
  type ZcashIntentDataRequest,
} from "../logic/zcashPrimitives";

export type { ZcashMemo, ZcashTxData, ZcashUtxo } from "../logic/intent";

/**
 * POC — stateless Coin Module API for one Zcash currency. The account state a
 * send needs travels in the intent's data (`ZcashTxData`), which the caller
 * builds from the account; it is private, so this API is served locally only.
 */
export function createApi(currencyId: string) {
  const coinModule = {
    lastBlock: (context: ZcashContext) => lastBlock(context, currencyId),
    validateAddress: async (_context: ZcashContext, address, parameters) =>
      isValidZcashAddress(address, parameters.currencyId ?? currencyId),
    getNextSequence: (_context: ZcashContext, _address) => getNextSequence(),
    estimateFees: (context: ZcashContext, intent) =>
      estimateFees(context, currencyId, intent as ZcashIntent),
    craftTransaction: (context: ZcashContext, intent, options?) =>
      craftTransaction(context, currencyId, intent as ZcashIntent, options?.customFees),
    craftTransactionData: (_context: ZcashContext, intent): ZcashTxData =>
      craftTransactionData(intent as ZcashIntent),
    combine: (context: ZcashContext, tx, signature) => combine(context, currencyId, tx, signature),
    broadcast: (context: ZcashContext, tx) => broadcast(context, currencyId, tx),
    validateIntent: (context: ZcashContext, intent, _balances, options?) =>
      validateIntent(context, currencyId, intent as ZcashIntent, options?.customFees),
    // Transparent only, per address: shielded funds belong to the account layer (ADR-064).
    getBalance: (context: ZcashContext, address) => getBalance(context, currencyId, address),
    listOperations: (context: ZcashContext, address, options) =>
      listOperations(context, currencyId, address, options),
  } satisfies CoinModuleImpl<ZcashCoinConfig, ZcashMemo, ZcashTxData>;

  return {
    ...coinModule,
    // The primitives ADR-064's UTXO account module asks of a coin module (`UtxoPrimitives`).
    deriveAddress: async (
      _context: ZcashContext,
      request: { key: string; derivationMode: string; chain: number; index: number },
    ) => deriveAddress(currencyId, request),
    listAddressTransactions: (
      context: ZcashContext,
      address: string,
      options: Parameters<typeof listAddressTransactions>[3],
    ) => listAddressTransactions(context, currencyId, address, options),
    getTransaction: (context: ZcashContext, txid: string) =>
      getTransaction(context, currencyId, txid),
    selectInputs: async (_context: ZcashContext, request: { candidates: UtxoCandidate[] }) =>
      selectInputs(request.candidates),
    // Shielded & account-layer primitives (`ZcashPrimitives` port for account-module-zcash).
    scanShielded: (context: ZcashContext, request: ScanShieldedRequest) =>
      scanShielded(context, currencyId, request),
    deriveShieldedAddress: (context: ZcashContext, viewingKey: string) =>
      deriveShieldedAddress(context, currencyId, viewingKey),
    getShieldedChainTip: (context: ZcashContext) => getShieldedChainTip(context, currencyId),
    isNoteMature: (noteBlockHeight: number, referenceHeight: number | null) =>
      isMatureAtHeight(noteBlockHeight, referenceHeight),
    buildIntentData: (request: ZcashIntentDataRequest) =>
      buildZcashAccountIntentData(currencyId, request),
    extractCraftedInputs: (craftedTransaction: string, candidateNullifiers?: ReadonlySet<string>) =>
      extractCraftedInputs(craftedTransaction, candidateNullifiers),
  };
}
