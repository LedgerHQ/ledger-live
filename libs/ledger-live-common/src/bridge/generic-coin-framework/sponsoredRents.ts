import type { SignedOperation } from "@ledgerhq/types-live";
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

/** A transfer handed to the network, until its outcome is known. */
export type UnresolvedTransfer = Readonly<{
  txId: string;
  signedOperation: SignedOperation;
  /** Every submission of these bytes was refused for the bytes themselves. */
  refused: boolean;
}>;

export type SponsoredRent = Readonly<{
  mainAccountId: string;
  rent: RentToDeliver;
  /** What the transfer needs, out of all the energy the order delivers. */
  energyNeeded: bigint;
  /** The payment's submit hasn't returned, so nothing on-chain can be its delivery yet. */
  submitting: boolean;
  /** Null for a rent Swap paid: its transfer is built elsewhere. */
  transfer: RentedTransfer | null;
  /** The delegations that proved this rent's delivery: no other rent can use them. */
  delegationIds: readonly string[];
  deliveredAt: number | null;
  unresolvedTransfer: UnresolvedTransfer | null;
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
    delegationIds: [],
    deliveredAt: null,
    unresolvedTransfer: null,
    settled: false,
  });
}

export function markRentSubmitted(paymentTxId: string): void {
  update(paymentTxId, { submitting: false });
}

export function settleRent(paymentTxId: string): void {
  update(paymentTxId, { settled: true });
}

export function setUnresolvedTransfer(
  paymentTxId: string,
  unresolvedTransfer: UnresolvedTransfer | null,
): void {
  update(paymentTxId, { unresolvedTransfer });
}

export function getRent(paymentTxId: string): SponsoredRent | null {
  return rents.get(paymentTxId) ?? null;
}

/** The rent that keeps this account from renting again; null when it may. */
export function getRentHold(mainAccountId: string): SponsoredRent | null {
  for (const rent of rents.values()) {
    if (rent.mainAccountId === mainAccountId && !rent.settled) return rent;
  }
  return null;
}

function delegationsClaimedElsewhere(paymentTxId: string): string[] {
  return [...rents].flatMap(([id, { delegationIds }]) => (id === paymentTxId ? [] : delegationIds));
}

// No await between the check and the claim: two rents read at once can't share a delegation.
function claimDelivery(paymentTxId: string, delegationIds: readonly string[]): boolean {
  const claimed = new Set(delegationsClaimedElsewhere(paymentTxId));
  if (delegationIds.some(id => claimed.has(id))) return false;
  const deliveredAt = rents.get(paymentTxId)?.deliveredAt ?? Date.now();
  update(paymentTxId, { delegationIds, deliveredAt });
  return true;
}

/** Reads a held rent's delivery from the chain, and claims the delegations that prove it. */
export async function readRent(
  seam: SponsoredCoinApi,
  paymentTxId: string,
): Promise<RentDeliveryState> {
  const held = rents.get(paymentTxId);
  if (!held) throw new Error("No rent is held for this payment");
  const state = await seam.readRentDelivery(held.rent, {
    claimedElsewhere: delegationsClaimedElsewhere(paymentTxId),
    proven: held.delegationIds,
  });
  if (!state.delivered || claimDelivery(paymentTxId, state.delegationIds)) return state;
  return { ...state, delivered: false, delegationIds: [] };
}

/** Ends the account's hold once the chain shows it may rent again. One read: the caller repeats it. */
export async function refreshRentHold(
  seam: SponsoredCoinApi,
  mainAccountId: string,
  onPaymentFailed?: (paymentTxId: string) => void,
): Promise<void> {
  const held = getRentHold(mainAccountId);
  if (!held || held.submitting) return;
  const { paymentTxId } = held.rent;
  let deliveredBefore = held.deliveredAt !== null;
  if (!deliveredBefore) {
    const { payment, delivered } = await readRent(seam, paymentTxId);
    if (payment.status === "failed") {
      settleRent(paymentTxId);
      onPaymentFailed?.(paymentTxId);
      return;
    }
    deliveredBefore = delivered;
  }
  if (await seam.isRentSettled(held.rent, deliveredBefore)) settleRent(paymentTxId);
}

export function resetRentsForTests(): void {
  rents.clear();
  listeners.clear();
}
