import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type { TronCoinConfig } from "../../config";
import type {
  TronifyEligibility,
  TronifyUnsignedTransaction,
  TronifySignedTransaction,
} from "../../network/tronify/types";
import type { RentPayCoin } from "../constants";

/** Energy-rent providers integrated in coin-tron. Only Tronify for now. */
export type EnergyProviderId = "tronify";

/** Lifecycle status of an energy-rent order. */
export type EnergyRentStatus = "pending" | "paid" | "delivered" | "failed" | "unknown";

export type EnergyRentEligibility = TronifyEligibility;

/** Inputs to request a quote / create an order, provider-agnostic. */
export type EnergyRentRequest = {
  /** Address paying for the rent (buyer). */
  payerAddress: string;
  /** Address that receives the delegated energy. */
  receiverAddress: string;
  payCoin: RentPayCoin;
  /** Energy the transfer needs: what the delivery check waits for. */
  energy: bigint;
  /** Energy units to order. */
  rentedEnergy: bigint;
  /** Desired rental duration in seconds; adapted to the provider's supported windows. */
  durationSeconds: number;
  /** Extra TRX to bundle for bandwidth, in TRX (e.g. 0.8). Defaults to 0; not sold with a TRX payment. */
  extraTrx?: number;
  /** Ceiling on what the created order may cost (provider-native decimal string, same unit as
   * {@link EnergyRentOrder.payCoinAmt}); `craftEnergyRentTransaction` rejects an order exceeding it. */
  maxPayCoinAmt?: string;
  /** Currency {@link maxPayCoinAmt} is denominated in; the order's `payCoinCode` must match it. */
  maxPayCoinCode?: string;
};

/** Provider-agnostic price quote. Amounts kept as provider-native decimal strings. */
export type EnergyRentQuote = {
  /** Tronify's `pledgeNum`: in USDT payment it also covers TX-A's own energy, so it exceeds the
   * request's. The delivery gate keeps using the request's TX-C energy. */
  energy: bigint;
  /**
   * Rental window actually quoted. Providers only sell fixed windows, so this is rounded up
   * from the requested duration and may exceed it (the price reflects this window, not the request).
   */
  durationSeconds: number;
  /** Currency the buyer pays in, e.g. "USDT"; absent when a USDT quote came back without one. */
  payCoinCode?: string;
  /** Total amount to pay, decimal string in `payCoinCode` units. */
  payCoinAmt?: string;
  fees: {
    energy?: string;
    trx?: string;
    bandwidth?: string;
    activateAccount?: string;
  };
};

/** A created order plus the unsigned payment the wallet must sign. */
export type EnergyRentOrder = {
  orderId: string;
  /** Unsigned payment transaction to sign (do not broadcast) and pass to `broadcastEnergyRentTransaction`. */
  transaction: EnergyRentUnsignedTransaction;
  payCoinCode: string;
  payCoinAmt: string;
};

/** An order whose payment passed the checks run before signing. */
export type VerifiedEnergyRentOrder = EnergyRentOrder & {
  /** When the payment stops being valid on-chain, in ms since epoch: the `expiration` of its bytes. */
  paymentExpiresAt: number;
};

// Tron-shaped payment tx; aliased at the logic layer so callers don't import from network/.
export type EnergyRentUnsignedTransaction = TronifyUnsignedTransaction;
export type EnergyRentSignedTransaction = TronifySignedTransaction;

/**
 * An energy-rent marketplace client. `getEnergyRentQuote` / `craftEnergyRentTransaction` /
 * `broadcastEnergyRentTransaction` / `getEnergyRentStatus` in the switch delegate to this.
 */
export interface EnergyProvider {
  id: EnergyProviderId;
  getQuote(
    logger: Logger,
    config: TronCoinConfig,
    request: EnergyRentRequest,
  ): Promise<EnergyRentQuote>;
  createOrder(
    logger: Logger,
    config: TronCoinConfig,
    request: EnergyRentRequest,
  ): Promise<EnergyRentOrder>;
  submitPayment(
    logger: Logger,
    config: TronCoinConfig,
    payment: { orderId: string; signedTransaction: EnergyRentSignedTransaction },
  ): Promise<void>;
  getOrderStatus(
    logger: Logger,
    config: TronCoinConfig,
    order: EnergyRentOrderRef,
  ): Promise<EnergyRentStatus>;
  checkEligibility(logger: Logger, config: TronCoinConfig): Promise<EnergyRentEligibility>;
}

/** Identifies an order to look up. The payer address is required to scope the provider query. */
export type EnergyRentOrderRef = {
  orderId: string;
  payerAddress: string;
};
