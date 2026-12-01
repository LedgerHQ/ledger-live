import BigNumber from "bignumber.js";
import type { SpendableNote } from "../network/types";
import type { ZcashTransferType } from "../types/bridge";
import { classifyZcashRecipient, deriveZcashTransferType } from "./address";
import { decodeCraftedTransaction } from "./craftedTransaction";
import type { ZcashTxData, ZcashUtxo } from "./intent";
import { zcashNetworkOf } from "./network";
import { accountPubkeyFromXpub } from "./transparentKeys";

export type ZcashShieldedNoteInput = {
  txid: string;
  outputIndex: number;
  value: string;
  nullifier: string;
  rho: string;
  rseed: string;
  cmx: string;
  position: string;
  recipient: string;
};

export type ZcashIntentDataRequest = {
  sourcePool: "transparent" | "ironwood";
  recipient: string;
  xpub: string;
  syncedHeight: number;
  accountIndex: number;
  ufvk?: string;
  shieldedSynced: boolean;
  utxos: ZcashUtxo[];
  transparentTotal: bigint;
  notes: ZcashShieldedNoteInput[];
  shieldedTotal: bigint;
};

export type ZcashIntentDataResult = {
  data: ZcashTxData;
  transferType: ZcashTransferType;
  spendsShielded: boolean;
};

/**
 * Builds the stateless `ZcashTxData` payload from account-layer inputs.
 * Minimizes private material: UFVK only for shielded-involved sends, notes only
 * for shielded-input sends, UTXOs + account pubkey only for transparent-input sends.
 */
export function buildZcashAccountIntentData(
  currencyId: string,
  req: ZcashIntentDataRequest,
): ZcashIntentDataResult {
  const network = zcashNetworkOf(currencyId);
  const senderClass = req.sourcePool === "ironwood" ? "private" : "public";
  const recipientClass = req.recipient ? classifyZcashRecipient(req.recipient, network) : undefined;
  const recipientType =
    recipientClass && !("error" in recipientClass) ? recipientClass.recipientType : undefined;

  const transferType = deriveZcashTransferType(senderClass, recipientType);
  const spendsTransparent =
    transferType === "transparent" || transferType === "transparent-to-shielded";
  const spendsShielded = transferType === "shielded" || transferType === "shielded-to-transparent";
  const needsUfvk = transferType !== "transparent";

  const spendableNotes: SpendableNote[] = spendsShielded
    ? req.notes
        .map(n => ({
          txid: n.txid,
          outputIndex: n.outputIndex,
          amount: new BigNumber(n.value),
          nullifier: n.nullifier,
          rho: n.rho,
          rseed: n.rseed,
          cmx: n.cmx,
          position: n.position,
          recipient: n.recipient,
        }))
        .sort((a, b) => b.amount.comparedTo(a.amount) ?? 0)
    : [];

  const transparentAccountPubkey = spendsTransparent ? accountPubkeyFromXpub(req.xpub) : undefined;

  const data: ZcashTxData = {
    type: "zcash",
    transferType,
    syncedHeight: req.syncedHeight,
    accountIndex: req.accountIndex,
    ...(needsUfvk && req.ufvk ? { ufvk: req.ufvk } : {}),
    ...(transparentAccountPubkey ? { transparentAccountPubkey } : {}),
    ...(spendsTransparent ? { utxos: req.utxos } : {}),
    ...(spendsShielded ? { notes: spendableNotes } : {}),
    shieldedKeyAvailable: Boolean(req.ufvk),
    spendableTotal: spendsShielded ? req.shieldedTotal : req.transparentTotal,
    shieldedSynced: req.shieldedSynced,
  };

  return { data, transferType, spendsShielded };
}

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");

/**
 * Extracts the spent transparent outpoints and spent shielded nullifiers from
 * a crafted PCZT envelope so an account layer can reserve them without
 * depending on the PCZT wire format.
 */
export function extractCraftedInputs(
  craftedTransaction: string,
  candidateNullifiers?: ReadonlySet<string>,
): { transparentOutpoints: string[]; shieldedNullifiers: string[] } {
  const transparentOutpoints: string[] = [];
  const shieldedNullifiers: string[] = [];

  const { pcztTransaction } = decodeCraftedTransaction(craftedTransaction);
  const parsed = pcztTransaction as {
    transparentInputs?: Array<{ prevoutTxid: Uint8Array; prevoutIndex: number }>;
    ironwoodBundle?: { actions: Array<{ nullifier: Uint8Array }> } | null;
  };

  for (const inp of parsed.transparentInputs ?? []) {
    const txidHex = toHex(Uint8Array.from([...inp.prevoutTxid].reverse()));
    transparentOutpoints.push(`${txidHex}-${inp.prevoutIndex}`);
  }

  for (const action of parsed.ironwoodBundle?.actions ?? []) {
    const nfHex = toHex(action.nullifier);
    if (!candidateNullifiers || candidateNullifiers.has(nfHex)) {
      shieldedNullifiers.push(nfHex);
    }
  }

  return { transparentOutpoints, shieldedNullifiers };
}
