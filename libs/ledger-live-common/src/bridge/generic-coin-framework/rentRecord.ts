import type { PendingEnergyRent } from "@domain/entity-pending-energy-rent";
import type { RentToDeliver } from "./sponsored";

type HeldRent = Readonly<{ mainAccountId: string; rent: RentToDeliver }>;

export function toRentRecord({ mainAccountId, rent }: HeldRent): PendingEnergyRent {
  const { terms, ...ids } = rent;
  const { expectedEnergy, payment } = terms;
  return {
    mainAccountId,
    ...ids,
    terms: {
      ...terms,
      expectedEnergy: expectedEnergy.toString(),
      payment: { ...payment, amount: payment.amount.toString() },
    },
  };
}

export function fromRentRecord({ mainAccountId, terms, ...ids }: PendingEnergyRent): HeldRent {
  const { expectedEnergy, payment } = terms;
  return {
    mainAccountId,
    rent: {
      ...ids,
      terms: {
        ...terms,
        expectedEnergy: BigInt(expectedEnergy),
        payment: { ...payment, amount: BigInt(payment.amount) },
      },
    },
  };
}
