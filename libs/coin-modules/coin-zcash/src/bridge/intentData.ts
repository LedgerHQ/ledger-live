import BigNumber from "bignumber.js";
import type { ZcashTxData, ZcashUtxo } from "../logic/utils/intent";
import { selectNotes } from "../logic/utils/coinSelection";
import { isTransparentInput } from "../logic/utils/intent";
import {
  collectAllSelectableIronwoodNotes,
  collectSelectableIronwoodNotes,
} from "../logic/utils/spendability";
import { accountPubkeyFromXpub } from "../logic/utils/transparentKeys";
import type {
  Transaction,
  ZcashAccount,
  ZcashOperationExtra,
  ZcashTransferType,
} from "../types/bridge";
import { isShieldedTransfer } from "../types/bridge";
import { ZcashUtxoNotInAccount } from "../types/errors";
import { getWalletAccount } from "./getWalletAccount";
import { getReservedNullifiers } from "./note-reservation";
import { resolveTransparentUtxos } from "./statusHelpers";

const sumValues = (values: BigNumber[]): BigNumber =>
  values.reduce((sum, v) => sum.plus(v), new BigNumber(0));

const IRONWOOD_BUNDLE: ReadonlySet<ZcashTransferType> = new Set([
  "shielded",
  "shielded-to-transparent",
  "transparent-to-shielded",
]);

/**
 * The intent payload of a Zcash send, from the account: the generic framework's
 * `BridgeApi.buildIntentData(transaction, account)`. Synchronous, as that hook is.
 *
 * It runs the bridge's own funnel (`resolveTransparentUtxos`,
 * `collectSelectableIronwoodNotes` with the in-flight reservations), so the API
 * prices and crafts what the bridge would. Each UTXO carries the derivation of the
 * address it pays, read from the wallet-btc storage the sync filled.
 *
 * It carries only what the transfer type needs: no note and no UFVK for a t→t
 * send, no UTXO for a shielded-input one.
 */
export function buildZcashIntentData(account: ZcashAccount, transaction: Transaction): ZcashTxData {
  const transferType = transaction.transferType ?? "transparent";
  const walletAccount = getWalletAccount(account);
  const data: ZcashTxData = {
    type: "zcash",
    transferType,
    accountIndex: walletAccount.params.index,
    // As the bridge's `marginalFeeFor`: an account not synced yet prices at height 0.
    syncedHeight: account.blockHeight ?? 0,
  };

  if (isTransparentInput(transferType)) {
    const derivations = new Map(
      walletAccount.xpub.storage
        .getUniquesAddresses({})
        .map(a => [a.address, { derivationScope: a.account, addressIndex: a.index }]),
    );
    data.utxos = resolveTransparentUtxos(account, { ...transaction, transferType }).map(
      (utxo): ZcashUtxo => {
        const derivation = utxo.address ? derivations.get(utxo.address) : undefined;
        if (!derivation) {
          throw new ZcashUtxoNotInAccount(
            "Can't sign this transaction: one of your Zcash coins isn't recognized by this account yet. Please re-sync your account and try again.",
            { txid: utxo.hash, vout: utxo.outputIndex },
          );
        }
        return {
          hash: utxo.hash,
          outputIndex: utxo.outputIndex,
          value: BigInt(utxo.value.toFixed(0)),
          address: utxo.address as string,
          ...derivation,
        };
      },
    );
    data.transparentAccountPubkey = accountPubkeyFromXpub(account.xpub as string);
    // Unbounded, as `hasBoundedTransparentShortfall` reads it: a coin-control selection as is.
    const candidates = transaction.selectedUtxos ?? account.bitcoinResources?.utxos ?? [];
    data.spendableTotal = BigInt(sumValues(candidates.map(u => u.value)).toFixed(0));
  } else {
    const reserved = getReservedNullifiers(account);
    data.notes = collectSelectableIronwoodNotes(account, reserved);
    // Unbounded, as `hasBoundedIronwoodShortfall` reads it. Above it, selection fails anyway, which
    // is the bridge's "Insufficient shielded balance" whichever total it compared against.
    data.spendableTotal = BigInt(
      sumValues(collectAllSelectableIronwoodNotes(account, reserved).map(n => n.amount)).toFixed(0),
    );
    data.shieldedSynced = account.privateInfo !== undefined && account.privateInfo !== null;
  }

  const ufvk = account.privateInfo?.ufvk;
  data.shieldedKeyAvailable = Boolean(ufvk);
  if (IRONWOOD_BUNDLE.has(transferType) && ufvk) data.ufvk = ufvk;
  return data;
}

/**
 * The pending row of a Zcash send on the generic path
 * (`BridgeApi.describeOptimisticOperation`), carrying what the bridge's
 * `signOperation` puts on its own: the value spent including the fee, the
 * shielded/private flags and the memo the renderers read, and what the send
 * spends, so the next send does not select it again: the UTXOs
 * (`pendingSpentOutpoints` reads `inputs`/`inputRefs`) and the notes' nullifiers
 * (`getReservedNullifiers` reads `shieldedNullifiers`).
 *
 * The notes are replayed from the account with the marginal fee the estimation
 * recorded on the transaction (`feeParameters.marginalFee`): the same selection
 * `craftTransaction` made, since nothing is reserved between the two.
 */
export function describeZcashOptimisticOperation(
  account: ZcashAccount,
  transaction: Transaction & { fees?: BigNumber | null; feeParameters?: Record<string, unknown> },
): { value?: BigNumber; extra: ZcashOperationExtra } {
  const fee = transaction.fees ?? undefined;
  const extra: ZcashOperationExtra = {
    zcashShielded: true,
    ...(isShieldedTransfer(transaction) && { zcashPrivate: true }),
    ...(transaction.memo && { memo: transaction.memo }),
  };
  if (isTransparentInput(transaction.transferType)) {
    // Every resolved UTXO is spent; `pendingSpentOutpoints` reads them back so the next send skips them.
    const inputRefs = resolveTransparentUtxos(account, transaction).flatMap(utxo =>
      utxo.address
        ? [{ hash: utxo.hash, outputIndex: utxo.outputIndex, address: utxo.address }]
        : [],
    );
    if (inputRefs.length > 0) {
      extra.inputRefs = inputRefs;
      extra.inputs = inputRefs.map(r => `${r.hash}-${r.outputIndex}`);
    }
  }
  const marginalFee = Number(transaction.feeParameters?.marginalFee);
  if (!isTransparentInput(transaction.transferType) && Number.isFinite(marginalFee)) {
    const notes = collectSelectableIronwoodNotes(account, getReservedNullifiers(account));
    const selection = selectNotes(notes, transaction.amount, transaction.transferType, marginalFee);
    if (selection) extra.shieldedNullifiers = selection.selectedNotes.map(n => n.nullifier);
  }
  return { ...(fee && { value: transaction.amount.plus(fee) }), extra };
}
