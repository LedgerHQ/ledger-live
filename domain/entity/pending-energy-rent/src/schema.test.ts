import { PendingEnergyRentsSchema } from "./schema";
import { mockPendingEnergyRent } from "./schema.mock";

const rent = mockPendingEnergyRent();

describe("PendingEnergyRentsSchema", () => {
  it("reads back what was written as JSON", () => {
    const rents = [rent, mockPendingEnergyRent({ paymentTxId: "payment-2" })];

    expect(PendingEnergyRentsSchema.parse(JSON.parse(JSON.stringify(rents)))).toEqual(rents);
    expect(PendingEnergyRentsSchema.parse([])).toEqual([]);
  });

  it("still reads a rent that an earlier version of the app saved", () => {
    const savedEarlier = [
      {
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
      },
    ];

    expect(PendingEnergyRentsSchema.parse(savedEarlier)).toMatchObject(savedEarlier);
  });

  it.each(Object.keys(rent))("refuses the whole list when one rent has no %s", field => {
    const incomplete = Object.fromEntries(Object.entries(rent).filter(([key]) => key !== field));

    expect(PendingEnergyRentsSchema.safeParse([rent, incomplete]).success).toBe(false);
  });

  it.each([
    ["an amount with decimals", { payment: { ...rent.terms.payment, amount: "1.5" } }],
    ["a negative amount", { payment: { ...rent.terms.payment, amount: "-1" } }],
    ["an amount as a number", { expectedEnergy: 64_285 }],
    ["an unknown pay coin", { payment: { ...rent.terms.payment, payCoin: "TRC" } }],
    ["no payment expiry", { paymentExpiresAt: undefined }],
    ["no rental duration", { rentalSeconds: 0 }],
  ])("refuses %s", (_label, terms) => {
    const invalid = { ...rent, terms: { ...rent.terms, ...terms } };

    expect(PendingEnergyRentsSchema.safeParse([invalid]).success).toBe(false);
  });

  it("refuses the ciphertext of a locked app", () => {
    expect(PendingEnergyRentsSchema.safeParse("U2FsdGVkX1").success).toBe(false);
  });
});
