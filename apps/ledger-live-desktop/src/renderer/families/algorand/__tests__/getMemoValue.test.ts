import type { Transaction } from "@ledgerhq/live-common/families/algorand/types";
import getMemoValue from "../getMemoValue";
import algorandFamily from "../index";

const makeTransaction = (memoValue: string | null | undefined) => {
  return { family: "algorand", memoValue } as Transaction;
};

describe("algorand getMemoValue", () => {
  it("returns the memo value", () => {
    expect(getMemoValue(makeTransaction("Algorand note"))).toBe("Algorand note");
  });

  it.each([null, undefined])("returns undefined when the memo value is %s", memoValue => {
    expect(getMemoValue(makeTransaction(memoValue))).toBeUndefined();
  });

  it("is exposed through the algorand family contract", () => {
    expect(algorandFamily.getMemoValue).toBe(getMemoValue);
  });
});
