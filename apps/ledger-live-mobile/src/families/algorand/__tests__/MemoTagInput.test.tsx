import React from "react";
import BigNumber from "bignumber.js";
import { render, screen } from "@tests/test-renderer";
import type { Transaction as AlgorandTransaction } from "@ledgerhq/live-common/families/algorand/types";
import MemoTagInput from "../MemoTagInput";

const makeTransaction = (patch: Partial<AlgorandTransaction> = {}) => {
  return {
    family: "algorand",
    mode: "send",
    amount: new BigNumber(0),
    recipient: "",
    useAllAmount: false,
    ...patch,
  } as AlgorandTransaction;
};

const onChange = jest.fn();

const getLastPatch = () => onChange.mock.calls[onChange.mock.calls.length - 1][0].patch;

describe("algorand MemoTagInput", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("sets memo for the legacy bridge and the note memoType/memoValue for the generic one", async () => {
    const { user } = render(<MemoTagInput onChange={onChange} />);

    await user.type(screen.getByTestId("memo-tag-input"), "test memo");

    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ value: "test memo" }));
    expect(getLastPatch()(makeTransaction())).toMatchObject({
      memo: "test memo",
      memoType: "note",
      memoValue: "test memo",
    });
  });

  it("clears every memo field of a transaction that has a note when the input is emptied", async () => {
    const { user } = render(<MemoTagInput onChange={onChange} />);

    await user.type(screen.getByTestId("memo-tag-input"), "a");
    await user.clear(screen.getByTestId("memo-tag-input"));

    const patched = getLastPatch()(
      makeTransaction({
        memo: "old note",
        memoType: "note",
        memoValue: "old note",
      }),
    );
    expect(patched.memo).toBeUndefined();
    expect(patched.memoType).toBeNull();
    expect(patched.memoValue).toBeUndefined();
  });
});
