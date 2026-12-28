import type { RentPayment } from "../../../bridge/generic-coin-framework/sponsored";
import type { SponsoredShortfall } from "./offerAffordability";

/** The account's family exposes no sponsored-send seam, so the sponsored flow can't run for it. */
export class SponsoredSendUnavailableError extends Error {
  override name = "SponsoredSendUnavailableError";
  constructor() {
    super("Sponsored send is unavailable for this account");
  }
}

/** The rent payment was signed too close to its expiry to be sent. */
export class SponsoredPaymentExpiredError extends Error {
  override name = "SponsoredPaymentExpiredError";
  constructor() {
    super("The rent payment expired before it could be sent");
  }
}

/** No sponsored fee was approved on Review to bind the rent order to. */
export class SponsoredFeeNotApprovedError extends Error {
  override name = "SponsoredFeeNotApprovedError";
  constructor() {
    super("No sponsored fee was approved on Review");
  }
}

/** The transfer changed since its sponsored fee was approved on Review. */
export class SponsoredTransferChangedError extends Error {
  override name = "SponsoredTransferChangedError";
  constructor() {
    super("The transfer changed since its sponsored fee was approved");
  }
}

/** The rent order asks for another asset than the option approved on Review pays in. */
export class SponsoredPayAssetMismatchError extends Error {
  override name = "SponsoredPayAssetMismatchError";
  constructor() {
    super("The rent order is paid in another asset than the approved option");
  }
}

/** A rent paid for this account hasn't landed yet, so a second order would pay twice. */
export class SponsoredRentPendingError extends Error {
  override name = "SponsoredRentPendingError";
  constructor() {
    super("A rent paid for this account is still arriving");
  }
}

/** The balances, net of pending sends, don't cover the rent and what both transactions burn. */
export class SponsoredRentShortfallError extends Error {
  override name = "SponsoredRentShortfallError";
  readonly shortfall: SponsoredShortfall;
  readonly rent: RentPayment;
  constructor(shortfall: SponsoredShortfall, rent: RentPayment) {
    super("The balance doesn't cover the rent");
    this.shortfall = shortfall;
    this.rent = rent;
  }
}

/** The balance, net of pending sends, no longer covers the transfer the rent is paid for. */
export class SponsoredAmountShortfallError extends Error {
  override name = "SponsoredAmountShortfallError";
  constructor() {
    super("The balance doesn't cover the transfer");
  }
}

/** The rent couldn't be locked on the account, so its payment wasn't sent. */
export class SponsoredRentNotReservedError extends Error {
  override name = "SponsoredRentNotReservedError";
  constructor() {
    super("The rent couldn't be reserved on the account");
  }
}

/** The rent payment was sent, but the chain doesn't show it yet. */
export class SponsoredPaymentUnconfirmedError extends Error {
  override name = "SponsoredPaymentUnconfirmedError";
  constructor() {
    super("The rent payment couldn't be confirmed");
  }
}

/** The rent payment failed on-chain: it burned a fee, but paid no rent. */
export class SponsoredPaymentFailedError extends Error {
  override name = "SponsoredPaymentFailedError";
  constructor() {
    super("The rent payment failed on-chain");
  }
}

/** The provider refunded the rent: no more energy is coming from it. */
export class SponsoredOrderRefundedError extends Error {
  override name = "SponsoredOrderRefundedError";
  constructor() {
    super("The rent order was refunded");
  }
}

/** The rent is paid, but its energy wasn't seen arriving in time. */
export class SponsoredDeliveryTimeoutError extends Error {
  override name = "SponsoredDeliveryTimeoutError";
  constructor() {
    super("The rented energy didn't arrive in time");
  }
}

/** The signed transfer wasn't sent in time, so no block can include it. */
export class SponsoredTransferExpiredError extends Error {
  override name = "SponsoredTransferExpiredError";
  constructor() {
    super("The signed transfer expired before it could be sent");
  }
}

/** The Send flow was closed or reset before its signed transfer was sent. */
export class SponsoredSendClosedError extends Error {
  override name = "SponsoredSendClosedError";
  constructor() {
    super("The send was closed before its transfer was sent");
  }
}

/** The sponsored transfer failed for good, so another one can be signed. */
export class SponsoredTransferFailedError extends Error {
  override name = "SponsoredTransferFailedError";
  constructor() {
    super("The sponsored transfer failed on the network");
  }
}
