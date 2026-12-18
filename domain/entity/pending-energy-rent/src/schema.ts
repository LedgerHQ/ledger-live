import { z } from "zod";

const IdSchema = z.string().min(1);
const TimestampMsSchema = z.number().int().positive();
/** A whole number of base units, or of energy: JSON has no bigint. */
const WholeAmountSchema = z.string().regex(/^\d+$/, "Expected a whole number");

/** What the chain is compared with to tell whether the rent was paid and delivered. */
export const EnergyRentTermsSchema = z.object({
  orderedAt: TimestampMsSchema,
  paymentExpiresAt: TimestampMsSchema,
  expectedEnergy: WholeAmountSchema,
  rentalSeconds: z.number().int().positive(),
  payment: z.object({
    payCoin: z.enum(["USDT", "TRX"]),
    payee: IdSchema,
    amount: WholeAmountSchema,
  }),
});

/** An energy rent whose payment may have been sent and isn't settled yet. A new field must be
 * optional or have a default: one saved rent that can't be read blocks renting on the device. */
export const PendingEnergyRentSchema = z.object({
  mainAccountId: IdSchema,
  orderId: IdSchema,
  payerAddress: IdSchema,
  receiverAddress: IdSchema,
  paymentTxId: IdSchema,
  terms: EnergyRentTermsSchema,
});

export const PendingEnergyRentsSchema = z.array(PendingEnergyRentSchema);
