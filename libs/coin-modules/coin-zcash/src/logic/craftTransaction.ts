import bs58 from "bs58";
import { NotEnoughBalance } from "@ledgerhq/ledger-wallet-framework/errors";
import type { CraftedTransaction, FeeEstimation } from "@ledgerhq/coin-module-framework/api/types";
import type { ZcashContext } from "../config";
import { ZcashNotesNotYetSpendable, ZcashShieldedKeyMissing } from "../types/errors";
import type { ZcashTransferType } from "../types/bridge";
import { encodeCraftedTransaction } from "./utils/craftedTransaction";
import { normalizeZcashIntent, type ZcashIntent } from "./utils/intent";
import { planSend } from "./utils/planSend";
import { transparentPubkeyAt } from "./utils/transparentKeys";
import { buildIronwoodPczt, buildPczt, type CraftPlan } from "./utils/buildPczt";

/** Transfer types whose transaction carries an Ironwood bundle, hence a V6 (see bridge/signOperation.ts). */
const IRONWOOD_BUNDLE: ReadonlySet<ZcashTransferType> = new Set([
  "shielded",
  "shielded-to-transparent",
  "transparent-to-shielded",
]);

/** The P2PKH script of a transparent address (Base58Check, 2-byte version, 20-byte hash). */
function p2pkhScript(address: string): string {
  const payload = Buffer.from(bs58.decode(address)).subarray(2, 22);
  if (payload.length !== 20) throw new Error("a spent UTXO does not pay a transparent address");
  return "76a914" + payload.toString("hex") + "88ac";
}

function isNotePositionPastAnchor(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return message.includes("compute_ironwood_witnesses") && message.includes("anchor_total_leaves");
}

/**
 * Builds the PCZT of the send the intent describes, from the plan `estimateFees`
 * prices (`planSend`): the bridge's `prepareTransaction` feeds its
 * `signOperation` the same way. A caller fee that differs is refused: the
 * builder accepts only the exact ZIP-317 fee.
 *
 * Each UTXO's signing pubkey is derived from the account pubkey and the UTXO's
 * derivation, as the bridge's `mapTransparentInputs` derives it from the xpub.
 * A t→t send identifies the account by that pubkey alone: the UFVK is read only
 * by the sends whose Ironwood bundle needs it.
 *
 * Returns the envelope the signer and `combine` read (`craftedTransaction.ts`).
 * `details` repeats nothing private.
 */
export async function craftTransaction(
  context: ZcashContext,
  currencyId: string,
  rawIntent: ZcashIntent,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const intent = normalizeZcashIntent(currencyId, rawIntent);
  const { data } = intent;
  const plan = await planSend(context, currencyId, intent);
  if (!plan.sufficient) throw new NotEnoughBalance();
  const fee = BigInt(plan.fee.toFixed(0));
  if (customFees && customFees.value !== fee) {
    throw new Error(`the fee must be the ZIP-317 fee of the send: ${fee}`);
  }
  if (data.accountIndex === undefined) throw new Error("the intent carries no account index");

  const accountPubkey = data.transparentAccountPubkey;
  if (plan.utxos.length > 0 && !accountPubkey) {
    throw new Error("a transparent-input send needs the account pubkey");
  }
  const transparentInputs = plan.utxos.map(utxo => ({
    txid: Buffer.from(utxo.hash, "hex").reverse().toString("hex"),
    vout: utxo.outputIndex,
    scriptPubKey: p2pkhScript(utxo.address),
    valueZat: utxo.value.toString(),
    pubkey: transparentPubkeyAt(accountPubkey as string, utxo.derivationScope, utxo.addressIndex),
    derivationScope: utxo.derivationScope,
    addressIndex: utxo.addressIndex,
  }));
  const spends = plan.selectedNotes.map(note => ({
    recipient: note.recipient,
    valueZat: note.amount.toFixed(0),
    rho: note.rho,
    rseed: note.rseed,
    cmx: note.cmx,
    position: note.position,
  }));
  const memo = intent.memo?.type === "string" ? intent.memo.value : undefined;

  const craftPlan: CraftPlan = {
    accountIndex: data.accountIndex,
    feeZat: fee.toString(),
    spends,
    transparentInputs,
    outputs: [
      {
        address: intent.recipient,
        valueZat: plan.amount.toFixed(0),
        ...(memo !== undefined && { memo }),
      },
    ],
  };

  let built;
  if (IRONWOOD_BUNDLE.has(data.transferType)) {
    if (!data.ufvk) throw new ZcashShieldedKeyMissing();
    built = await buildIronwoodPczt(context, currencyId, { ...craftPlan, ufvk: data.ufvk }).catch(
      err => {
        if (isNotePositionPastAnchor(err)) throw new ZcashNotesNotYetSpendable();
        throw err;
      },
    );
  } else {
    built = await buildPczt(context, currencyId, {
      ...craftPlan,
      transparentAccountPubkey: accountPubkey as string,
    });
  }

  return {
    transaction: encodeCraftedTransaction({
      pczt: built.pcztHex,
      pcztTransaction: built.pcztTransaction,
    }),
    details: {
      fee,
      amount: BigInt(plan.amount.toFixed(0)),
      inputs: plan.utxos.map(u => `${u.hash}-${u.outputIndex}`),
      shieldedSpendIds: plan.selectedNotes.map(n => n.nullifier),
    },
  };
}
