import type {
  RentDeliveryState,
  RentDeliveryTerms,
  RentToDeliver,
} from "../../../../bridge/generic-coin-framework/sponsored";

export const RENT_TERMS: RentDeliveryTerms = {
  orderedAt: 1_000_000,
  paymentExpiresAt: 1_360_000,
  expectedEnergy: 65_000n,
  rentalSeconds: 3_600,
  payment: { payCoin: "USDT", payee: "TPayee", amount: 3_200_000n },
};

export const RENT: RentToDeliver = {
  orderId: "o1",
  payerAddress: "TPayer",
  receiverAddress: "TPayer",
  paymentTxId: "txA",
  terms: RENT_TERMS,
};

const PAID = { status: "paid", blockHeight: 101, blockTime: 1_003_000, fee: 345_000n } as const;

export const RENT_DELIVERED: RentDeliveryState = {
  payment: PAID,
  delivered: true,
  delegationIds: ["delegation-1"],
};
export const RENT_PAID_ONLY: RentDeliveryState = {
  payment: PAID,
  delivered: false,
  delegationIds: [],
};
export const RENT_PAYMENT_FAILED: RentDeliveryState = {
  payment: { status: "failed" },
  delivered: false,
  delegationIds: [],
};
export const RENT_PAYMENT_UNKNOWN: RentDeliveryState = {
  payment: { status: "unknown" },
  delivered: false,
  delegationIds: [],
};
