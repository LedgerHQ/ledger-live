import { log } from "@ledgerhq/logs";
import type { Account } from "@ledgerhq/types-live";
import type {
  SponsoredCoinApi,
  SponsoredTransferBlock,
} from "../../../bridge/generic-coin-framework/sponsored";
import { getRent, readRent } from "../../../bridge/generic-coin-framework/sponsoredRents";
import { checkRentedTransfer } from "../../../bridge/generic-coin-framework/sponsoredTransfer";
import { within } from "../../../bridge/generic-coin-framework/within";
import { delay } from "../../../promise";
import { SponsoredSendUnavailableError } from "./errors";

export const RENT_POLL_INTERVAL_MS = 3_000;
/** For the energy to arrive, then again for the transfer to be possible. */
export const RENT_DELIVERY_TIMEOUT_MS = 120_000;
/** For a payment to show up after its upload failed: it was most likely never broadcast. */
export const FAILED_UPLOAD_TIMEOUT_MS = 30_000;
/** For the last look at whether the order is over, once the wait is. */
export const RENT_SETTLEMENT_TIMEOUT_MS = 10_000;

export type RentedTransferWait =
  | Readonly<{
      status: "ready" | "paymentFailed" | "orderRefunded" | "paymentUnconfirmed" | "undelivered";
    }>
  | Readonly<{ status: "blocked"; reason: SponsoredTransferBlock }>;

/** How an undelivered rent's order ended; null while energy may still come from it. */
async function readOrderEnd(
  seam: SponsoredCoinApi,
  paymentTxId: string,
): Promise<RentedTransferWait | null> {
  const held = getRent(paymentTxId);
  // Energy that arrived once can still serve this transfer, even if the order was refunded since.
  if (held?.deliveredAt !== null) return null;
  const settlement = await seam.readRentSettlement(held.rent, held.proofIds);
  // The last delivery read may still be running, and have found the energy meanwhile.
  if (getRent(paymentTxId)?.deliveredAt !== null) return null;
  if (settlement === "paymentFailed") return { status: "paymentFailed" };
  // "settled" can be an order delivered all the same: starting again would pay for it twice.
  return settlement === "refunded" ? { status: "orderRefunded" } : null;
}

const orNull = (reading: Promise<RentedTransferWait | null>) =>
  reading.catch(error => {
    log("sponsored-send", "rent delivery check failed", { error });
    return null;
  });

/** Waits until this rent's own energy arrived and its transfer can be sent. Null once `isStale`. */
export async function awaitRentedTransfer({
  seam,
  paymentTxId,
  getAccount,
  uploadFailed,
  isRecheck,
  isStale,
}: Readonly<{
  seam: SponsoredCoinApi;
  paymentTxId: string;
  getAccount: () => Account | null;
  uploadFailed: boolean;
  /** The order may be over already: this is looked at right after the first read, not only at the end. */
  isRecheck: boolean;
  isStale: () => boolean;
}>): Promise<RentedTransferWait | null> {
  const startedAt = Date.now();
  let paid = false;
  let deliveredAt: number | null = null;
  let block: SponsoredTransferBlock = "unreadable";

  const deadline = (): number => {
    if (deliveredAt !== null) return deliveredAt + RENT_DELIVERY_TIMEOUT_MS;
    const awaitsFailedUpload = uploadFailed && !paid;
    return startedAt + (awaitsFailedUpload ? FAILED_UPLOAD_TIMEOUT_MS : RENT_DELIVERY_TIMEOUT_MS);
  };

  const readOnce = async (): Promise<RentedTransferWait | null> => {
    const { payment, delivered } = await readRent(seam, paymentTxId);
    if (payment.status === "failed") return { status: "paymentFailed" };
    if (payment.status !== "paid") return null;
    paid = true;
    if (!delivered) return null;
    deliveredAt ??= Date.now();
    const account = getAccount();
    if (!account) throw new SponsoredSendUnavailableError();
    const check = await checkRentedTransfer(seam, account, paymentTxId, payment);
    if (check.status === "ready") return { status: "ready" };
    block = check.reason;
    return null;
  };

  const timeoutOutcome = (): RentedTransferWait => {
    if (deliveredAt !== null) return { status: "blocked", reason: block };
    return { status: paid ? "undelivered" : "paymentUnconfirmed" };
  };

  const readEnd = () => within(orNull(readOrderEnd(seam, paymentTxId)), RENT_SETTLEMENT_TIMEOUT_MS);

  let checksEndNow = isRecheck;
  while (!isStale()) {
    const reading = orNull(readOnce());
    const outcome = await within(reading, deadline() - Date.now());
    if (outcome) return outcome;
    const timedOut = Date.now() >= deadline();
    if (deliveredAt === null && (timedOut || checksEndNow)) {
      checksEndNow = false;
      const end = await readEnd();
      if (end) return end;
    }
    if (timedOut) return timeoutOutcome();
    await delay(RENT_POLL_INTERVAL_MS);
  }
  return null;
}
