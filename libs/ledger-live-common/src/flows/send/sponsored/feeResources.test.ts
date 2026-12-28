import type { Transaction } from "../../../generated/types";
import { regularResourcesOf } from "./feeResources";

const withFeeParameters = (feeParameters?: Record<string, unknown>) =>
  ({ family: "tron", feeParameters }) as unknown as Transaction;

const MEASURED = {
  energyEstimated: true,
  energyFromAccount: "64285",
  bandwidthFromAccount: "345",
};

describe("regularResourcesOf", () => {
  it("reads what the fee estimate takes from the account", () => {
    expect(regularResourcesOf(withFeeParameters(MEASURED))).toEqual({
      energyFromAccount: "64285",
      bandwidthFromAccount: "345",
    });
  });

  it.each([
    ["there is no transaction", null],
    ["the fee isn't estimated yet", withFeeParameters()],
    [
      "the estimate failed and reports zeros",
      withFeeParameters({
        energyEstimated: false,
        energyFromAccount: "0",
        bandwidthFromAccount: "0",
      }),
    ],
    ["the family has no such estimate", { family: "evm" } as unknown as Transaction],
  ])("is unknown while %s", (_, transaction) => {
    expect(regularResourcesOf(transaction)).toBeNull();
  });
});
