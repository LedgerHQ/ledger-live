import BigNumber from "bignumber.js";
import { fromOperationExtraRaw, toOperationExtraRaw } from "./serialization";

const CONTRACT = "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u";

describe("operation extra serialization", () => {
  it("keeps the amount and the contract through a round trip", () => {
    const extra = { amount: new BigNumber("1000000000000000000"), contract: CONTRACT };

    const raw = toOperationExtraRaw(extra);

    expect(raw).toEqual({ amount: "1000000000000000000", contract: CONTRACT });
    expect(fromOperationExtraRaw(raw)).toEqual(extra);
  });

  it("leaves the contract out of an extra that has only an amount", () => {
    const amount = new BigNumber(5);
    const raw = toOperationExtraRaw({ amount });

    expect(raw).toStrictEqual({ amount: "5" });
    expect(fromOperationExtraRaw(raw)).toEqual({ amount });
  });

  it("keeps the contract of an extra that has no amount", () => {
    const raw = toOperationExtraRaw({ contract: CONTRACT });

    expect(raw).toStrictEqual({ contract: CONTRACT });
    expect(fromOperationExtraRaw(raw)).toEqual({ contract: CONTRACT });
  });
});
