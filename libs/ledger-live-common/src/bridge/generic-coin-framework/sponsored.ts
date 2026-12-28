import { findCryptoCurrencyByNetwork } from "./utils";
import { loadSponsoredApiForFamily } from "../../coin-modules/registry";
import type { AssetInfo, FeeOptionMeta } from "@ledgerhq/coin-module-framework/api/index";
import type { Unit } from "@domain/entity-currency-unit";

export type RentPayCoin = "USDT" | "TRX";

export type EnergyRentRequest = {
  payerAddress: string;
  receiverAddress: string;
  energy: bigint;
  durationSeconds: number;
  extraTrx?: number;
  // Cost ceiling: craftEnergyRentTransaction refuses a request without one.
  maxPayCoinAmt?: string;
  maxPayCoinCode?: string;
};

/** What the chain is compared with to tell an order's delivery, fixed before its payment is signed. */
export type RentDeliveryTerms = {
  /** The time of the chain's head before the order existed, in ms since epoch. */
  orderedAt: number;
  expectedEnergy: bigint;
  rentalSeconds: number;
  /** When the payment stops being valid on-chain, in ms since epoch. */
  paymentExpiresAt: number;
  payment: { payCoin: RentPayCoin; payee: string; amount: bigint };
};

export type EnergyRentOrder = {
  orderId: string;
  transaction: unknown;
  payCoinCode: string;
  payCoinAmt: string;
  /** When the payment stops being valid on-chain, in ms since epoch, read from its verified bytes. */
  paymentExpiresAt: number;
  delivery: RentDeliveryTerms;
};

/** A failed rent order the Send flow explains instead of reporting a generic payment failure. */
export type RentOrderRejection =
  | Readonly<{ reason: "insufficientBalance" }>
  | Readonly<{ reason: "priceAboveApproved"; offered: RentPayment }>;

export type RentToDeliver = {
  orderId: string;
  payerAddress: string;
  receiverAddress: string;
  paymentTxId: string;
  terms: RentDeliveryTerms;
};

/** `fee` is what the payment burned, in native base units. `failed` is final; `unknown` covers
 * everything else. */
export type RentPaymentState =
  | { status: "paid"; blockHeight: number; blockTime: number; fee: bigint }
  | { status: "failed" }
  | { status: "unknown" };

export type RentDeliveryState = {
  payment: RentPaymentState;
  delivered: boolean;
  /** The delegations that prove `delivered`; empty while it's false. */
  delegationIds: string[];
};

/** Whether the account may rent again without risking to pay twice for the same energy.
 * "paymentFailed" also covers a payment that never reached the chain: neither takes the funds. */
export type RentSettlement = "open" | "settled" | "refunded" | "paymentFailed";

/** The asset a sponsored fee is paid in, with the unit the Send flow displays it in: the framework's
 * `AssetInfo` only identifies an asset, so the seam carries the unit itself. */
export type SponsoredFeeAsset = AssetInfo & { unit: Unit };

export type RentNetworkFees = { rentPayment: bigint; transfer: bigint };

/** The native amount the provider sends along with the energy, and the part of it that pays for the
 * rent payment's own burn. */
export type RentTopUp = { total: bigint; forPayment: bigint };

/** What the transfer takes from the resources the account had before any rent, as integer strings. */
export type AccountResourcesUsed = { energyFromAccount: string; bandwidthFromAccount: string };

/** `value` is the rent in `feeAsset` base units: what the user approves. `networkFees` is burned on
 * top of it, net of `topUp`, and `originalValue` is the standard fee it replaces, all in the
 * network's native base units. No delta: the amounts can be in different units. */
export type SponsoredFeeQuote = {
  feeAsset: SponsoredFeeAsset;
  value: bigint;
  networkFees: RentNetworkFees;
  topUp: RentTopUp;
  originalValue: bigint;
  resources?: AccountResourcesUsed;
};

/** The rent payment the app locks against the payer until it syncs. */
export type RentPayment = { asset: SponsoredFeeAsset; amount: bigint };

/** What was approved for the rent payment and the transfer, against what the payment cost. */
export type SponsoredTransferApproval = {
  payCoin: RentPayCoin;
  rentApproved: bigint;
  rentPaid: bigint;
  networkFees: RentNetworkFees;
  topUp: RentTopUp;
  payment: { blockHeight: number; blockTime: number; fee: bigint };
};

/** What a pending operation takes from each balance, until a block includes it. */
export type PendingDebit = { txId: string | undefined; trx: bigint; token: bigint };

export type SponsoredTransferToCheck = {
  sender: string;
  recipient: string;
  tokenAddress: string;
  amount: bigint;
  /** The crafted transfer, once it exists. */
  rawDataHex?: string;
  approval: SponsoredTransferApproval;
  /** The account's pending operations, but the rent payment and this transfer. */
  otherPending: PendingDebit[];
  /** When the rent was ordered, in ms since epoch: its top-up can only arrive after. */
  orderedAt: number;
  /** When the caller stops waiting, in ms since epoch. */
  answerBy?: number;
};

/** Why a sponsored transfer can't be signed now. `unreadable`: the chain didn't give its cost. */
export type SponsoredTransferBlock = "energy" | "fee" | "trx" | "token" | "unreadable";

/** `burn` is the native amount the transfer takes. */
export type SponsoredTransferCheck =
  | { status: "ready"; burn: bigint }
  | { status: "blocked"; reason: SponsoredTransferBlock };

/** `expiresAt`: from then on no block can include the transfer, in ms since epoch. */
export type SentTransfer = { txId: string; rawDataHex: string; expiresAt: number };

/** `failed` is final; `unknown` is anything else. */
export type SentTransferOutcome = "succeeded" | "failed" | "unknown";

/** Models TRON energy rental only; not validated against a second mechanism. A method's optional
 * `feeOptionId` names the sponsored option it is about; without it, `feeOptionId` is meant. */
export interface SponsoredCoinApi {
  readonly feeOptionId: string;
  readonly providerName: string;
  /** The provider's terms, which the user accepts by signing the rent payment. */
  readonly providerTermsUrl: string;
  /** Status error keys the sponsored fee pays for; the Send flow drops them before gating Review. */
  readonly waivesErrorKeys: readonly string[];
  /** Status warning keys the sponsored fee makes moot; the Send flow hides them. */
  readonly waivesWarningKeys: readonly string[];
  /** Decimal-string sequence for the TX-A pending reservation: a local dedup key, not a nonce. */
  reservationDedupKey(paymentTxId: string): string;
  listFeeOptions(intent: unknown): Promise<FeeOptionMeta[]>;
  estimateSponsoredFeeQuote(intent: unknown, feeOptionId?: string): Promise<SponsoredFeeQuote>;
  /** Whether the provider takes this asset as payment: eligibility is asked for such sends only. */
  paysFeeIn(asset: AssetInfo): boolean;
  /** Rejects when the provider's verdict cannot be had: a rejection is never "allowed". */
  checkEligibility(): Promise<"allowed" | "blocked">;
  /** `approvedFee` is the sponsored fee approved on Review, in `feeAsset` base units: the order is
   * bound to it. It asks for `approvedTopUp`, or for the configured one without it. */
  buildEnergyRentRequest(
    intent: unknown,
    approvedFee: bigint,
    feeOptionId?: string,
    approvedTopUp?: bigint,
  ): Promise<EnergyRentRequest>;
  craftEnergyRentTransaction(
    request: EnergyRentRequest,
    feeOptionId?: string,
  ): Promise<EnergyRentOrder>;
  /** Null for a failure the flow reports as a generic payment failure. */
  classifyRentOrderError(error: unknown): RentOrderRejection | null;
  submitEnergyRentPayment(payment: { orderId: string; signedTransaction: unknown }): Promise<void>;
  /** Whether this very order's energy arrived: any other order can put energy on the account.
   * `claimedElsewhere` proved another payment's delivery; `proven` proved this one earlier. */
  readRentDelivery(
    rent: RentToDeliver,
    known?: { claimedElsewhere?: readonly string[]; proven?: readonly string[] },
  ): Promise<RentDeliveryState>;
  /** Reads finalized data only. `proofIds` are the delegations that last proved the delivery. */
  readRentSettlement(rent: RentToDeliver, proofIds: readonly string[]): Promise<RentSettlement>;
  checkSponsoredTransfer(transfer: SponsoredTransferToCheck): Promise<SponsoredTransferCheck>;
  describeSentTransfer(signedTransaction: string): SentTransfer;
  readSentTransfer(txId: string): Promise<SentTransferOutcome>;
  /** Whether the account has the energy now, whatever order it came from. */
  isEnergyDelivered(target: { receiverAddress: string; energyNeeded: bigint }): Promise<boolean>;
  // Family-owned so the generic Send flow never handles the opaque `transaction` directly.
  getEnergyRentSignaturePayload(transaction: unknown): { toSign: string; paymentTxId: string };
  buildSignedEnergyRentTransaction(transaction: unknown, deviceSignature: string): unknown;
  rentPayment(order: EnergyRentOrder, feeOptionId?: string): RentPayment;
}

/** Null unless `kind` is "local" and the family registers a sponsored seam. Pass the network id, not a token's currency id. */
export async function getSponsoredCoinApi(
  network: string,
  kind: string,
): Promise<SponsoredCoinApi | null> {
  if (kind !== "local") return null;
  const currency = findCryptoCurrencyByNetwork(network);
  const createSponsoredApi = currency && (await loadSponsoredApiForFamily(currency.family));
  return createSponsoredApi ? createSponsoredApi(currency.id) : null;
}
