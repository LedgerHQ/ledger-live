import { log } from "@ledgerhq/logs";
import type { Account } from "@ledgerhq/types-live";
import type {
  SponsoredCoinApi,
  SponsoredTransferBlock,
} from "../../../bridge/generic-coin-framework/sponsored";
import { readRent } from "../../../bridge/generic-coin-framework/sponsoredRents";
import { checkRentedTransfer } from "../../../bridge/generic-coin-framework/sponsoredTransfer";
import { within } from "../../../bridge/generic-coin-framework/within";
import { delay } from "../../../promise";
import { SponsoredSendUnavailableError } from "./errors";

export const RENT_POLL_INTERVAL_MS = 3_000;
/** For the energy to arrive, then again for the transfer to be possible. */
export const RENT_DELIVERY_TIMEOUT_MS = 120_000;
/** For a payment to show up after its upload failed: it was most likely never broadcast. */
export const FAILED_UPLOAD_TIMEOUT_MS = 30_000;

export type RentedTransferWait =
  | Readonly<{ status: "ready" | "paymentFailed" | "paymentUnconfirmed" | "undelivered" }>
  | Readonly<{ status: "blocked"; reason: SponsoredTransferBlock }>;

/** What an earlier check of the same rent already saw, so a check that reads nothing keeps it. */
export type RentSeenEarlier = Readonly<{ paid: boolean; block: SponsoredTransferBlock | null }>;

export const NOTHING_SEEN: RentSeenEarlier = { paid: false, block: null };

/** Waits until this rent's own energy arrived and its transfer can be sent. Null once `isStale`. */
export async function awaitRentedTransfer({
  seam,
  paymentTxId,
  getAccount,
  uploadFailed,
  isStale,
  earlier = NOTHING_SEEN,
}: Readonly<{
  seam: SponsoredCoinApi;
  paymentTxId: string;
  getAccount: () => Account | null;
  uploadFailed: boolean;
  isStale: () => boolean;
  earlier?: RentSeenEarlier;
}>): Promise<RentedTransferWait | null> {
  const startedAt = Date.now();
  let paid = earlier.paid;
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

  while (!isStale()) {
    const reading = readOnce().catch(error => {
      log("sponsored-send", "rent delivery check failed", { error });
      return null;
    });
    const outcome = await within(reading, deadline() - Date.now());
    if (outcome) return outcome;
    if (Date.now() >= deadline()) {
      if (deliveredAt !== null) return { status: "blocked", reason: block };
      if (earlier.block) return { status: "blocked", reason: earlier.block };
      return { status: paid ? "undelivered" : "paymentUnconfirmed" };
    }
    await delay(RENT_POLL_INTERVAL_MS);
  }
  return null;
}
