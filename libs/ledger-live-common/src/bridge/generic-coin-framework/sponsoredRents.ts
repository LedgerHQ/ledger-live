import {
  PendingEnergyRentsSchema,
  type PendingEnergyRent,
} from "@domain/entity-pending-energy-rent";
import { log } from "@ledgerhq/logs";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import { fromRentRecord, toRentRecord } from "./rentRecord";
import type {
  RentDeliveryState,
  RentToDeliver,
  SponsoredCoinApi,
  SponsoredTransferApproval,
} from "./sponsored";
import { within } from "./within";

/** Our clock and the chain's may disagree, and a payment takes a few blocks to land. */
export const PAYMENT_EXPIRY_MARGIN_MS = 30_000;

export const RENT_SAVE_TIMEOUT_MS = 10_000;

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
  mainAccountId: string;
  rent: RentToDeliver;
  /** The payment's submit hasn't returned, so nothing on-chain can be its delivery yet. */
  submitting: boolean;
  /** Null for a rent Swap paid, whose transfer is built elsewhere, and for one loaded from disk. */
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

/** Where an app keeps its unsettled rents. `save` replaces the whole list, and resolves once the
 * list is on disk. */
export type RentStorage = Readonly<{
  load: () => Promise<unknown>;
  save: (rents: PendingEnergyRent[]) => Promise<void>;
}>;

// By payment id. Only unsettled rents are saved; a settled one stays in memory, as its delegations
// can't prove another one.
const rents = new Map<string, SponsoredRent>();
const listeners = new Set<() => void>();

/** Null until the saved rents are loaded: nobody may rent before, as one of them can be unsettled. */
let storage: RentStorage | null = null;
let lastSave: Promise<void> = Promise.resolve();

function notify(): void {
  for (const listener of listeners) listener();
}

function store(rent: SponsoredRent): void {
  rents.set(rent.rent.paymentTxId, rent);
  notify();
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

type HeldRent = Pick<SponsoredRent, "mainAccountId" | "rent" | "transfer">;

const unsettledRent = (rent: HeldRent): SponsoredRent => ({
  ...rent,
  submitting: false,
  proofIds: [],
  proofRevision: 0,
  claimedIds: [],
  deliveredAt: null,
  signedTransfer: null,
  settled: false,
});

/** Takes over the rents an earlier run left unsettled. Rejects when they can't be read, and then
 * nobody may rent; calling it again after a success does nothing. */
export async function loadRents(from: RentStorage): Promise<void> {
  if (storage) return;
  const saved = await from.load();
  const records = saved === undefined ? [] : PendingEnergyRentsSchema.parse(saved);
  // Another load ended first, and its rents may have changed since.
  if (storage) return;
  for (const record of records) {
    rents.set(record.paymentTxId, unsettledRent({ ...fromRentRecord(record), transfer: null }));
  }
  storage = from;
  notify();
}

export const areRentsLoaded = (): boolean => storage !== null;

// One write at a time, each with the rents held when it starts: an older list never lands last.
function queueSave(): Promise<void> {
  const save = lastSave.then(async () => {
    if (!storage) throw new Error("The saved rents aren't loaded");
    await storage.save([...rents.values()].filter(rent => !rent.settled).map(toRentRecord));
  });
  lastSave = save.catch(() => undefined);
  return save;
}

function saveInBackground(): void {
  queueSave().catch(error => log("sponsored-send", "rents not saved", { error }));
}

/** Resolves once the held rents are on disk, where a restart finds them. A write that takes too long
 * rejects here, but the next one still waits for it. */
export async function saveHeldRents(): Promise<void> {
  const saved = await within(
    queueSave().then(() => true),
    RENT_SAVE_TIMEOUT_MS,
  );
  if (!saved) throw new Error("Saving the held rents took too long");
}

/** Holds the account right before the payment is submitted, so no flow pays for its energy again. */
export function holdRent(rent: HeldRent): void {
  store({ ...unsettledRent(rent), submitting: true });
}

/** Forgets a held rent whose payment was never submitted. */
export function dropRent(paymentTxId: string): void {
  if (!rents.delete(paymentTxId)) return;
  notify();
  saveInBackground();
}

export function markRentSubmitted(paymentTxId: string): void {
  update(paymentTxId, { submitting: false });
}

export function settleRent(paymentTxId: string): void {
  if (!rents.has(paymentTxId)) return;
  update(paymentTxId, { settled: true });
  saveInBackground();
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

/** Whether this account can't rent now: a rent of it isn't settled, or the saved ones aren't known. */
export function isRentingBlocked(mainAccountId: string): boolean {
  return !areRentsLoaded() || getRentHold(mainAccountId) !== null;
}

/** The account's rent that isn't settled. Null as well while the saved ones aren't loaded. */
export function getRentHold(mainAccountId: string): SponsoredRent | null {
  for (const rent of rents.values()) {
    if (rent.mainAccountId === mainAccountId && !rent.settled) return rent;
  }
  return null;
}

/** The payment of the account's newest rent, settled or not. An order made before that rent can't be
 * paid: the rent's delegations would pass for the order's own. */
export function getLatestRentTxId(mainAccountId: string): string | null {
  const own = [...rents.values()].filter(rent => rent.mainAccountId === mainAccountId);
  return own.at(-1)?.rent.paymentTxId ?? null;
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

/** Ends the account's hold once the chain shows it may rent again. One read: the caller repeats it.
 * `onRentUnpaid` is for a payment that took no rent: it failed, or was never made. */
export async function refreshRentHold(
  seam: SponsoredCoinApi,
  mainAccountId: string,
  onRentUnpaid?: (paymentTxId: string) => void,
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
  if (settlement === "paymentFailed" || settlement === "neverPaid") onRentUnpaid?.(paymentTxId);
}

const EMPTY_STORAGE: RentStorage = { load: async () => undefined, save: async () => {} };

/** `null` leaves the saved rents to be loaded, as when an app starts. */
export function resetRentsForTests(testStorage: RentStorage | null = EMPTY_STORAGE): void {
  rents.clear();
  listeners.clear();
  storage = testStorage;
  lastSave = Promise.resolve();
}
