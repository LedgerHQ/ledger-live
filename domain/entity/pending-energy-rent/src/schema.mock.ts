import { PendingEnergyRentSchema } from "./schema";
import type { PendingEnergyRent } from "./types";

export function mockPendingEnergyRent(
  overrides: Partial<PendingEnergyRent> = {},
): PendingEnergyRent {
  return PendingEnergyRentSchema.parse({
    mainAccountId: "js:2:tron:payer:",
    orderId: "order-1",
    payerAddress: "payer",
    receiverAddress: "receiver",
    paymentTxId: "payment-1",
    terms: {
      orderedAt: 1_796_851_308_000,
      paymentExpiresAt: 1_796_851_635_000,
      expectedEnergy: "64285",
      rentalSeconds: 600,
      payment: { payCoin: "USDT", payee: "payee", amount: "3120000" },
    },
    ...overrides,
  });
}
