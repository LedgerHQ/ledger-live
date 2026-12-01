import type { z } from "zod";
import { InterestRateSchema } from "./schema";
import type { InterestRate } from "./types";

export function mockInterestRate(
  overrides?: Partial<z.input<typeof InterestRateSchema>>,
): InterestRate {
  return InterestRateSchema.parse({
    currencyId: "ethereum",
    rate: 0.0425,
    type: "APY",
    fetchAt: "2026-07-31T00:00:00.000Z",
    ...overrides,
  });
}
