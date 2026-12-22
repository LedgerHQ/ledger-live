import { log } from "@ledgerhq/logs";
import type { AccountId, Operation, SignedOperation } from "@ledgerhq/types-live";
import type {
  RentDeliveryState,
  RentToDeliver,
  SponsoredCoinApi,
  SponsoredTransferApproval,
} from "./sponsored";

/** Our clock and the chain's may disagree, and a payment takes a few blocks to land. */
export const PAYMENT_EXPIRY_MARGIN_MS = 30_000;

/** The transfer a rent was paid for, as approved on Review. */
export type RentedTransfer = Readonly<{
  sender: string;
  recipient: string;
  tokenAddress: string;
  amount: bigint;
  approval: Omit<SponsoredTransferApproval, "payment">;
}>;

/** A rent's signed transfer, kept from before its broadcast: no other one may be signed or sent. */
export type SignedTransfer = Readonly<{
  txId: string;
  signedOperation: SignedOperation;
  /** What its broadcast gave; null while its outcome is unknown. */
  sent: Operation | null;
}>;

export type SponsoredRent = Readonly<{
  mainAccountId: AccountId;
  rent: RentToDeliver;
  /** What the transfer needs, out of all the energy the order delivers. */
  energyNeeded: bigint;
  /** The payment's submit hasn't returned, so nothing on-chain can be its delivery yet. */
  submitting: boolean;
  /** Null for a rent Swap paid: its transfer is built elsewhere. */
  transfer: RentedTransfer | null;
  /** The delegations that last proved this rent's delivery. */
  proofIds: readonly string[];
  /** Moves when `proofIds` changes, and each time a read finds one of them gone. */
  proofRevision: number;
  /** Every delegation that ever proved this rent's delivery: no other rent can use them. */
  claimedIds: readonly string[];
  deliveredAt: number | null;
  signedTransfer: SignedTransfer | null;
  /** The chain showed that renting again can't pay twice for this energy. */
  settled: boolean;
}>;

// By payment id, in memory only. A settled rent stays: its delegations can't prove another one.
const rents = new Map<string, SponsoredRent>();
const listeners = new Set<() => void>();

function store(rent: SponsoredRent): void {
  rents.set(rent.rent.paymentTxId, rent);
  for (const listener of listeners) listener();
}

function update(paymentTxId: string, changes: Partial<SponsoredRent>): void {
  const rent = rents.get(paymentTxId);
  if (rent) store({ ...rent, ...changes });
}

export function subscribeRents(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Holds the account right before the payment is submitted, so no flow pays for its energy again. */
export function holdRent(
  rent: Pick<SponsoredRent, "mainAccountId" | "rent" | "energyNeeded" | "transfer">,
): void {
  store({
    ...rent,
    submitting: true,
    proofIds: [],
    proofRevision: 0,
    claimedIds: [],
    deliveredAt: null,
    signedTransfer: null,
    settled: false,
  });
}

export function markRentSubmitted(paymentTxId: string): void {
  update(paymentTxId, { submitting: false });
}

export function settleRent(paymentTxId: string): void {
  update(paymentTxId, { settled: true });
}

export function setSignedTransfer(
  paymentTxId: string,
  signedTransfer: SignedTransfer | null,
): void {
  update(paymentTxId, { signedTransfer });
}

export function getRent(paymentTxId: string): SponsoredRent | null {
  return rents.get(paymentTxId) ?? null;
}

/** The rent that keeps this account from renting again; null when it may. */
export function getRentHold(mainAccountId: AccountId): SponsoredRent | null {
  for (const rent of rents.values()) {
    if (rent.mainAccountId === mainAccountId && !rent.settled) return rent;
  }
  return null;
}

/** The account's newest rent, settled or not. */
export function getLatestRent(mainAccountId: AccountId): SponsoredRent | null {
  let latest: SponsoredRent | null = null;
  for (const rent of rents.values()) if (rent.mainAccountId === mainAccountId) latest = rent;
  return latest;
}

function delegationsClaimedElsewhere(paymentTxId: string): string[] {
  return [...rents].flatMap(([id, { claimedIds }]) => (id === paymentTxId ? [] : claimedIds));
}

// No await between the check and the claim: two rents read at once can't share a delegation.
function claimDelegations(paymentTxId: string, delegationIds: readonly string[]): boolean {
  const claimed = new Set(delegationsClaimedElsewhere(paymentTxId));
  if (delegationIds.some(id => claimed.has(id))) return false;
  const own = rents.get(paymentTxId)?.claimedIds ?? [];
  update(paymentTxId, { claimedIds: [...new Set([...own, ...delegationIds])] });
  return true;
}

/** Null when the rent's proof changed during the read: a delivered answer may tell an older state. */
async function readRentOnce(
  seam: SponsoredCoinApi,
  paymentTxId: string,
): Promise<RentDeliveryState | null> {
  const started = rents.get(paymentTxId);
  if (!started) throw new Error("No rent is held for this payment");
  if (started.proofIds.length === 0) return searchRentProof(seam, started);

  const state = await seam.readRentDelivery(started.rent, { proven: started.proofIds });
  const current = rents.get(paymentTxId) ?? started;
  if (state.delivered) return current.proofRevision === started.proofRevision ? state : null;
  if (current.proofIds !== started.proofIds) return null;
  // Before the search: a slower read of the same proof must not release anything meanwhile.
  update(paymentTxId, { proofRevision: current.proofRevision + 1 });
  if (state.payment.status !== "paid") return state;
  return searchRentProof(seam, rents.get(paymentTxId) ?? current);
}

/** Looks for the delegations that deliver this rent now, and keeps them as its proof. */
async function searchRentProof(
  seam: SponsoredCoinApi,
  { rent, proofRevision }: SponsoredRent,
): Promise<RentDeliveryState | null> {
  const { paymentTxId } = rent;
  const state = await seam.readRentDelivery(rent, {
    claimedElsewhere: delegationsClaimedElsewhere(paymentTxId),
  });
  if (!state.delivered || !claimDelegations(paymentTxId, state.delegationIds)) {
    return { ...state, delivered: false, delegationIds: [] };
  }
  const current = rents.get(paymentTxId);
  if (current?.proofRevision !== proofRevision) return null;
  update(paymentTxId, {
    proofIds: state.delegationIds,
    proofRevision: proofRevision + 1,
    deliveredAt: current.deliveredAt ?? Date.now(),
  });
  return state;
}

/** Reads a held rent's delivery from the chain, and claims the delegations that prove it. */
export async function readRent(
  seam: SponsoredCoinApi,
  paymentTxId: string,
): Promise<RentDeliveryState> {
  const state = (await readRentOnce(seam, paymentTxId)) ?? (await readRentOnce(seam, paymentTxId));
  if (!state) throw new Error("The rent's delivery changed while it was read");
  return state;
}

/** Ends the account's hold once the chain shows it may rent again. One read: the caller repeats it. */
export async function refreshRentHold(
  seam: SponsoredCoinApi,
  mainAccountId: AccountId,
  onPaymentFailed?: (paymentTxId: string) => void,
): Promise<void> {
  const held = getRentHold(mainAccountId);
  if (!held || held.submitting) return;
  const { paymentTxId } = held.rent;
  await readRent(seam, paymentTxId).catch(error => {
    log("sponsored-send", "rent delivery check failed", { error });
  });
  const proofIds = getRent(paymentTxId)?.proofIds ?? [];
  const settlement = await seam.readRentSettlement(held.rent, proofIds);
  if (settlement === "open") return;
  settleRent(paymentTxId);
  if (settlement === "paymentFailed") onPaymentFailed?.(paymentTxId);
}

export function resetRentsForTests(): void {
  rents.clear();
  listeners.clear();
}
