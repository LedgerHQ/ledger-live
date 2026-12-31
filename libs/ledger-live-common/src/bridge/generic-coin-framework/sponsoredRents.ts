import { log } from "@ledgerhq/logs";
import type { AccountId, Operation, SignedOperation } from "@ledgerhq/types-live";
import type {
  RentDeliveryState,
  RentPaymentState,
  RentSettlement,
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

/** The app's storage; `write` takes plain JSON, bigints tagged, and resolves once it is kept. */
export type RentStorage = Readonly<{
  read: () => Promise<unknown>;
  write: (saved: unknown[]) => Promise<void>;
}>;

// By payment id. A settled rent stays: its delegations can't prove another one.
const rents = new Map<string, SponsoredRent>();
const listeners = new Set<() => void>();
let storage: RentStorage | null = null;
let restored: Promise<void> = Promise.resolve();
/** The write in flight, if any: the next one starts after it, so an older one can't land last. */
let lastWrite: Promise<void> | null = null;
/** When saved rents that couldn't be read stop blocking a rent, and where to read them again. */
let unblock: Readonly<{ at: number; target: RentStorage }> | null = null;

const BIGINT_TAG = "$bigint";
/** Saved in place of rents that couldn't be read: since when. */
const UNREADABLE_TAG = "$unreadableSince";

/** Tronify forgets an order after 8 days: past that and its rental, its delegations prove nothing. */
const ORDER_LIFETIME_MS = 8 * 24 * 60 * 60 * 1000;

function isOver({ settled, rent }: SponsoredRent): boolean {
  const lifetime = Math.max(ORDER_LIFETIME_MS, rent.terms.rentalSeconds * 1000);
  return settled && Date.now() >= rent.terms.orderedAt + lifetime;
}

function save(): Promise<void> {
  const target = storage;
  if (!target) return Promise.resolve();
  // A signed transfer isn't kept: only the flow that signed it may send it, and a restart ends it.
  const saved = [...rents.values()].map(rent => ({ ...rent, signedTransfer: null }));
  const json = JSON.stringify(saved, (_key, value: unknown) =>
    typeof value === "bigint" ? { [BIGINT_TAG]: value.toString() } : value,
  );
  const plain: unknown[] = JSON.parse(json);
  const run = () => target.write(plain);
  // With none in flight it starts now: a read right after it sees it.
  const written = lastWrite ? lastWrite.then(run) : (async () => run())();
  const settled = written.catch(() => undefined);
  lastWrite = settled;
  void settled.then(() => {
    if (lastWrite === settled) lastWrite = null;
  });
  return written;
}

function saveInBackground(): void {
  save().catch((error: unknown) => log("sponsored-rents", "rents not saved", { error }));
}

function writeUnreadableMark(target: RentStorage, since: number): void {
  (async () => target.write([{ [UNREADABLE_TAG]: since }]))().catch((error: unknown) =>
    log("sponsored-rents", "unreadable mark not saved", { error }),
  );
}

function notify(): void {
  for (const listener of listeners) listener();
}

function parseSavedRents(saved: unknown): SponsoredRent[] {
  if (saved === null || saved === undefined) return [];
  // A hold must never be dropped: anything else, such as ciphertext, can't be read as no rents.
  if (!Array.isArray(saved)) throw new Error("The saved rents can't be read");
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- our own format, written by save()
  const parsed = JSON.parse(JSON.stringify(saved), (_key, value: unknown) =>
    value !== null && typeof value === "object" && BIGINT_TAG in value
      ? BigInt(String(value[BIGINT_TAG]))
      : value,
  ) as SponsoredRent[];
  return parsed.map(rent => ({
    ...rent,
    // A submit a restart cut is over: its payment is on chain or never will be.
    submitting: false,
    signedTransfer: null,
  }));
}

function unreadableSince(saved: unknown): number | null {
  if (!Array.isArray(saved) || saved.length !== 1) return null;
  const [entry] = saved;
  if (entry === null || typeof entry !== "object" || !(UNREADABLE_TAG in entry)) return null;
  return Number(entry[UNREADABLE_TAG]);
}

/** Saved rents that can't be read may hide a paid rent still landing, so they block every rent
 * until Tronify forgets its order; after that, none of them can matter. */
async function readSavedRents(target: RentStorage): Promise<SponsoredRent[]> {
  const read = await target.read().then(
    (saved: unknown) => ({ saved }),
    (error: unknown) => ({ error }),
  );
  const since = "saved" in read ? unreadableSince(read.saved) : null;
  if (since !== null && Number.isFinite(since)) {
    const now = Date.now();
    // A clock set back can't stretch the wait: it starts again from now, once.
    if (since > now) writeUnreadableMark(target, now);
    const until = Math.min(since, now) + ORDER_LIFETIME_MS;
    if (now >= until) return [];
    unblock = { at: until, target };
    throw new Error("The saved rents can't be read");
  }
  try {
    if ("error" in read) throw read.error;
    if (since !== null) throw new Error("The saved rents can't be read");
    return parseSavedRents(read.saved);
  } catch (error) {
    // The time is kept, not the bytes: no later read could tell which rents they held.
    const now = Date.now();
    writeUnreadableMark(target, now);
    unblock = { at: now + ORDER_LIFETIME_MS, target };
    throw error;
  }
}

/** Brings back the rents saved before a restart, then saves every change. Called once the app's
 * data can be read; a later call, after an unlock, keeps the rents already in memory. */
export function persistRents(target: RentStorage): Promise<void> {
  unblock = null;
  restored = readSavedRents(target).then(savedRents => {
    // The rents held meanwhile are newer: they go after the saved ones, and win over them.
    const held = [...rents.values()];
    rents.clear();
    for (const rent of savedRents) {
      if (!isOver(rent)) rents.set(rent.rent.paymentTxId, rent);
    }
    for (const rent of held) rents.set(rent.rent.paymentTxId, rent);
    storage = target;
    saveInBackground();
    notify();
  });
  return restored;
}

/** A hold checked before this resolves can miss the rent a restart left. */
export function whenRentsRestored(): Promise<void> {
  if (unblock && Date.now() >= unblock.at) return persistRents(unblock.target);
  return restored;
}

function store(rent: SponsoredRent): Promise<void> {
  rents.set(rent.rent.paymentTxId, rent);
  const saved = save();
  notify();
  return saved;
}

function update(paymentTxId: string, changes: Partial<SponsoredRent>): void {
  const rent = rents.get(paymentTxId);
  if (!rent) return;
  rents.set(paymentTxId, { ...rent, ...changes });
  saveInBackground();
  notify();
}

export function subscribeRents(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Holds the account right before the payment is submitted, so no flow pays for its energy again.
 * The hold is in memory at once; it resolves once it is saved, and the payment waits for that, so a
 * restart can't lose it. */
export function holdRent(
  rent: Pick<SponsoredRent, "mainAccountId" | "rent" | "energyNeeded" | "transfer">,
): Promise<void> {
  return store({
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

/** Drops a hold whose payment was never submitted: nothing was paid. */
export function dropRent(paymentTxId: string): void {
  if (!rents.delete(paymentTxId)) return;
  saveInBackground();
  notify();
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

/** The hold's settlement and the payment as the latest reads saw them: null when a read failed. */
export type RentHoldRefresh = Readonly<{
  settlement: RentSettlement | null;
  payment: RentPaymentState | null;
}>;

/** Ends the account's hold once the chain shows it may rent again. One read: the caller repeats it. */
export async function refreshRentHold(
  seam: SponsoredCoinApi,
  mainAccountId: AccountId,
  onPaymentFailed?: (paymentTxId: string) => void,
  onlyPaymentTxId?: string,
): Promise<RentHoldRefresh | null> {
  const held = getRentHold(mainAccountId);
  if (!held || held.submitting) return null;
  if (onlyPaymentTxId !== undefined && held.rent.paymentTxId !== onlyPaymentTxId) return null;
  const { paymentTxId } = held.rent;
  const payment = await readRent(seam, paymentTxId).then(
    state => state.payment,
    error => {
      log("sponsored-send", "rent delivery check failed", { error });
      return null;
    },
  );
  const proofIds = getRent(paymentTxId)?.proofIds ?? [];
  const settlement = await seam.readRentSettlement(held.rent, proofIds).catch(error => {
    log("sponsored-send", "rent settlement check failed", { error });
    return null;
  });
  if (settlement === null || settlement === "open") return { settlement, payment };
  settleRent(paymentTxId);
  if (settlement === "paymentFailed") onPaymentFailed?.(paymentTxId);
  return { settlement, payment };
}

export function resetRentsForTests(): void {
  rents.clear();
  listeners.clear();
  storage = null;
  restored = Promise.resolve();
  lastWrite = null;
  unblock = null;
}
