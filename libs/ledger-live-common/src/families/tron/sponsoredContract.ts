import type { TransactionIntent } from "@ledgerhq/coin-module-framework/api/index";
import type {
  createSponsoredSendApi,
  EnergyRentSignedTransaction,
  EnergyRentUnsignedTransaction,
  TronResourceBreakdown,
} from "@ledgerhq/coin-tron/api/index";
import type { TronMemo, TronTxData } from "@ledgerhq/coin-tron/types/index";
import type {
  EnergyRentOrder,
  EnergyRentRequest,
  RentOrderRejection,
  SponsoredCoinApi,
  SponsoredFeeQuote,
} from "../../bridge/generic-coin-framework/sponsored";

type Flat<T> = { [K in keyof T]: T[K] };
type Mutable<T> = { -readonly [K in keyof T]: T[K] };

export type TronIntent = TransactionIntent<TronMemo, TronTxData>;

export type TronRentRequest = Flat<
  EnergyRentRequest & { payCoin: "USDT" | "TRX"; rentedEnergy: bigint }
>;
type TronRentQuote = Flat<
  Omit<SponsoredFeeQuote, "resources"> & { resources: TronResourceBreakdown }
>;
type TronRentOrder = Flat<
  Omit<EnergyRentOrder, "transaction" | "paymentExpiresAt" | "delivery"> & {
    transaction: EnergyRentUnsignedTransaction;
  }
>;
type TronVerifiedRentOrder = TronRentOrder & Pick<EnergyRentOrder, "paymentExpiresAt" | "delivery">;

/** `SponsoredCoinApi` with coin-tron's types where live-common's are opaque or narrower. */
export type TronSponsoredContract = Omit<
  SponsoredCoinApi,
  | "listFeeOptions"
  | "estimateSponsoredFeeQuote"
  | "buildEnergyRentRequest"
  | "craftEnergyRentTransaction"
  | "classifyRentOrderError"
  | "submitEnergyRentPayment"
  | "getEnergyRentSignaturePayload"
  | "buildSignedEnergyRentTransaction"
  | "rentPayment"
> & {
  listFeeOptions: (intent: TronIntent) => ReturnType<SponsoredCoinApi["listFeeOptions"]>;
  estimateSponsoredFeeQuote: (intent: TronIntent, feeOptionId?: string) => Promise<TronRentQuote>;
  buildEnergyRentRequest: (
    intent: TronIntent,
    approvedFee: bigint,
    feeOptionId?: string,
    approvedTopUp?: bigint,
  ) => Promise<TronRentRequest>;
  craftEnergyRentTransaction: (
    request: TronRentRequest,
    feeOptionId?: string,
  ) => Promise<TronVerifiedRentOrder>;
  classifyRentOrderError: (error: unknown) => Mutable<RentOrderRejection> | null;
  submitEnergyRentPayment: (payment: {
    orderId: string;
    signedTransaction: EnergyRentSignedTransaction;
  }) => Promise<void>;
  getEnergyRentSignaturePayload: (
    transaction: EnergyRentUnsignedTransaction,
  ) => ReturnType<SponsoredCoinApi["getEnergyRentSignaturePayload"]>;
  buildSignedEnergyRentTransaction: (
    transaction: EnergyRentUnsignedTransaction,
    deviceSignature: string,
  ) => EnergyRentSignedTransaction;
  rentPayment: (
    order: TronRentOrder,
    feeOptionId?: string,
  ) => ReturnType<SponsoredCoinApi["rentPayment"]>;
};

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

// A method's parameters and raw return type must be identical (a sync method turned async fails);
// a value only has to fit.
type MemberMatches<Actual, Expected> = Actual extends (...args: infer ActualArgs) => infer Returned
  ? Expected extends (...args: infer ExpectedArgs) => infer ExpectedReturn
    ? [Equal<ActualArgs, ExpectedArgs>, Equal<Returned, ExpectedReturn>] extends [true, true]
      ? true
      : false
    : false
  : [Actual] extends [Expected]
    ? true
    : false;

type DriftedMembers<Actual, Expected> =
  | Exclude<keyof Actual, keyof Expected>
  | Exclude<keyof Expected, keyof Actual>
  | {
      [K in keyof Actual & keyof Expected]: MemberMatches<Actual[K], Expected[K]> extends true
        ? never
        : K;
    }[keyof Actual & keyof Expected];

type TronSponsoredSeam = ReturnType<typeof createSponsoredSendApi>;

/** coin-tron's seam once it matches the contract exactly; names the drifted members otherwise. */
export type CheckedTronSponsoredSeam = [
  DriftedMembers<TronSponsoredSeam, TronSponsoredContract>,
] extends [never]
  ? TronSponsoredContract
  : { driftedMembers: DriftedMembers<TronSponsoredSeam, TronSponsoredContract> };
