import BigNumber from "bignumber.js";
import { fromOperationExtraRaw, toOperationExtraRaw } from "./accountRawAssign";

describe("polkadot accountRawAssign", () => {
  it("revives Polkadot operation extra fields with BigNumber values", () => {
    const revived = fromOperationExtraRaw({
      palletMethod: "staking.bond",
      bondedAmount: "5000000000000",
    });

    expect(revived).toEqual({
      palletMethod: "staking.bond",
      bondedAmount: new BigNumber("5000000000000"),
      validatorStash: undefined,
      validators: undefined,
    });
  });

  it("serializes Polkadot operation extra fields to strings", () => {
    const raw = toOperationExtraRaw({
      palletMethod: "staking.unbond",
      unbondedAmount: new BigNumber("1000000000000"),
    });

    expect(raw).toEqual({
      palletMethod: "staking.unbond",
      unbondedAmount: "1000000000000",
      validatorStash: undefined,
      validators: undefined,
    });
  });

  it("passes through non-Polkadot operation extra unchanged", () => {
    const other = { ledgerOpType: "OUT" };
    expect(fromOperationExtraRaw(other)).toBe(other);
    expect(toOperationExtraRaw(other)).toBe(other);
  });
});
