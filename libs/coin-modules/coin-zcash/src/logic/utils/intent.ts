import BigNumber from "bignumber.js";
import type {
  StringMemo,
  TransactionIntent,
  TxData,
} from "@ledgerhq/coin-module-framework/api/types";
import type { SpendableNote } from "../../network/types";
import type { ZcashTransferType } from "../../types/bridge";
import { classifyZcashRecipient, deriveZcashTransferType } from "./address";
import { zcashNetworkOf } from "./network";
import { accountPubkeyFromXpub } from "./transparentKeys";

/**
 * One transparent UTXO the send may spend, with the BIP-44 derivation of the
 * address it pays (`derivationScope` 0 external / 1 change, `addressIndex`). The
 * signing pubkey is derived from the account pubkey, never taken from the caller.
 */
export type ZcashUtxo = {
  hash: string;
  outputIndex: number;
  value: bigint;
  address: string;
  derivationScope: number;
  addressIndex: number;
};

/** Opaque chain-specific payload stored inside a `ShieldedNote<ZcashNoteData>`. */
export type ZcashNoteData = {
  rho: string;
  rseed: string;
  cmx: string;
  position: string;
  recipient: string;
};

/**
 * The Zcash payload of an intent: what the send spends and how. An address
 * carries none of it — the UTXOs of an xpub account, the notes only a viewing
 * key decrypts — so the caller, which holds the account, supplies it.
 *
 * Only what the transfer type needs is present (see `bridge/intentData.ts`):
 * - `utxos`, `transparentAccountPubkey`: transparent-input sends; the UTXOs are
 *   already bounded to what the device can sign.
 * - `notes`: shielded-input sends, already through the spendability funnel
 *   (maturity, in-flight reservations, device bound).
 * - `ufvk`: sends carrying an Ironwood bundle; a t→t send never needs it.
 * - `syncedHeight`: sets the marginal fee (ZIP 2009). Absent, the explorer tip.
 *
 * The UFVK and the notes are private: this payload must stay in the wallet
 * process, which is why Zcash is never served by a remote coin module.
 */
export interface ZcashTxData extends TxData {
  type: "zcash";
  transferType: ZcashTransferType;
  accountIndex?: number;
  syncedHeight?: number;
  utxos?: ZcashUtxo[];
  transparentAccountPubkey?: string;
  notes?: SpendableNote[];
  ufvk?: string;
  /**
   * What the send type may spend in full, before the device bound caps `utxos` or
   * `notes`: the total that tells a send too large for one transaction from an
   * unaffordable one.
   */
  spendableTotal?: bigint;
  /** Whether the account exported its UFVK, without carrying it: paying a shielded address needs it. */
  shieldedKeyAvailable?: boolean;
  /** Whether the account holds shielded sync state at all: a shielded-input send needs it. */
  shieldedSynced?: boolean;
}

/**
 * Orthogonal `UtxoIntentData & ShieldedIntentData<ZcashNoteData>` shape produced by
 * `@ledgerhq/account-module-shielded`'s `createUtxoShieldedAccountModule`.
 */
export type AccountLayerIntentData = TxData & {
  accountKey?: string;
  inputs?: Array<{
    txid: string;
    vout: number;
    address: string;
    path: string;
    value?: string;
  }>;
  viewingKey?: string;
  syncedHeight?: number;
  accountIndex?: number;
  shieldedKeyAvailable?: boolean;
  shieldedSynced?: boolean;
  notes?: Array<{
    spendId: string;
    txid: string;
    outputIndex: number;
    value: string;
    data: ZcashNoteData;
  }>;
  shieldedSpendableTotal?: bigint;
};

/** A ZIP-302 memo, carried by shielded outputs only. */
export type ZcashMemo = StringMemo<"text">;

export type ZcashIntent = TransactionIntent<ZcashMemo, ZcashTxData> & { data: ZcashTxData };

export const isTransparentInput = (t: ZcashTransferType) =>
  t === "transparent" || t === "transparent-to-shielded";

function parseDerivationTail(path: string): { derivationScope: number; addressIndex: number } {
  const parts = path
    .split("/")
    .map(p => p.replace(/'$/, ""))
    .filter(p => /^\d+$/.test(p));
  const len = parts.length;
  return {
    derivationScope: len >= 2 ? Number(parts[len - 2]) : 0,
    addressIndex: len >= 1 ? Number(parts[len - 1]) : 0,
  };
}

function isZcashTxData(data: TxData): data is ZcashTxData {
  return data.type === "zcash" && "transferType" in data && typeof data.transferType === "string";
}

/**
 * Normalizes either a pre-built `ZcashIntent` (bridge / generic-adapter path) or an
 * orthogonal `UtxoIntentData & ShieldedIntentData<ZcashNoteData>` intent (from
 * `account-module-shielded`) into a `ZcashIntent`.
 */
export function normalizeZcashIntent(
  currencyId: string,
  intent: TransactionIntent<ZcashMemo, TxData> & { data: TxData; pool?: string },
): ZcashIntent {
  if (isZcashTxData(intent.data)) {
    return intent as ZcashIntent;
  }

  const raw = intent.data as AccountLayerIntentData;
  const senderClass =
    intent.pool === "ironwood" || intent.pool === "shielded" ? "private" : "public";
  const recipientClass = intent.recipient
    ? classifyZcashRecipient(intent.recipient, zcashNetworkOf(currencyId))
    : undefined;
  const recipientType =
    recipientClass && !("error" in recipientClass) ? recipientClass.recipientType : undefined;
  const transferType = deriveZcashTransferType(senderClass, recipientType);

  const spendsTransparent = isTransparentInput(transferType);
  let transparentTotal = 0n;
  const utxos: ZcashUtxo[] | undefined =
    spendsTransparent && raw.inputs
      ? raw.inputs.map(inp => {
          const val = BigInt(inp.value ?? "0");
          transparentTotal += val;
          const { derivationScope, addressIndex } = parseDerivationTail(inp.path);
          return {
            hash: inp.txid,
            outputIndex: inp.vout,
            value: val,
            address: inp.address,
            derivationScope,
            addressIndex,
          };
        })
      : undefined;

  const notes: SpendableNote[] | undefined =
    !spendsTransparent && raw.notes
      ? raw.notes
          .map(n => ({
            txid: n.txid,
            outputIndex: n.outputIndex,
            amount: new BigNumber(n.value),
            nullifier: n.spendId,
            rho: n.data.rho,
            rseed: n.data.rseed,
            cmx: n.data.cmx,
            position: n.data.position,
            recipient: n.data.recipient,
          }))
          .sort((a, b) => b.amount.comparedTo(a.amount) ?? 0)
      : undefined;

  const transparentAccountPubkey =
    spendsTransparent && raw.accountKey ? accountPubkeyFromXpub(raw.accountKey) : undefined;

  const normalizedData: ZcashTxData = {
    type: "zcash",
    transferType,
    ...(raw.accountIndex !== undefined ? { accountIndex: raw.accountIndex } : {}),
    ...(raw.syncedHeight !== undefined ? { syncedHeight: raw.syncedHeight } : {}),
    ...(utxos !== undefined ? { utxos } : {}),
    ...(transparentAccountPubkey !== undefined ? { transparentAccountPubkey } : {}),
    ...(notes !== undefined ? { notes } : {}),
    ...(transferType !== "transparent" && raw.viewingKey ? { ufvk: raw.viewingKey } : {}),
    spendableTotal: spendsTransparent ? transparentTotal : (raw.shieldedSpendableTotal ?? 0n),
    ...(raw.shieldedKeyAvailable !== undefined
      ? { shieldedKeyAvailable: raw.shieldedKeyAvailable }
      : {}),
    ...(raw.shieldedSynced !== undefined ? { shieldedSynced: raw.shieldedSynced } : {}),
  };

  return {
    ...intent,
    data: normalizedData,
  } as ZcashIntent;
}
