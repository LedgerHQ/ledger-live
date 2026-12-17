import { PendingEnergyRentSchema } from "./schema";
import { mockPendingEnergyRent } from "./schema.mock";

describe("mockPendingEnergyRent", () => {
  it("is valid and takes overrides", () => {
    const rent = mockPendingEnergyRent({ orderId: "order-2" });

    expect(PendingEnergyRentSchema.parse(rent)).toEqual(rent);
    expect(rent.orderId).toBe("order-2");
  });
});
