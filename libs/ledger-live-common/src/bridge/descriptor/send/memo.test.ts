import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { Transaction } from "../../../coin-modules/transaction-types";
import { fromTransactionRaw, toTransactionRaw } from "../../../transaction";
import { intentToMessageParams } from "@ledgerhq/coin-cosmos/logic/transaction/intentAdapter";
import { transactionToIntent } from "../../generic-coin-framework/utils";
import type { GenericTransaction } from "../../generic-coin-framework/types";
import {
  algorandMemoPatch,
  applyMemoToTransaction,
  buildRecipientTransactionPatch,
  cosmosMemoPatch,
  stacksMemoPatch,
} from "./memo";
import { TEXT_MEMO_TYPE } from "../../../families/solana/transactions";

it("solana: the inlined memo type is the one the family declares", () => {
  expect(applyMemoToTransaction("solana", "x")).toEqual({
    memoType: TEXT_MEMO_TYPE,
    memoValue: "x",
  });
});

describe("applyMemoToTransaction", () => {
  describe("empty value is treated as cleared (no memo/tag)", () => {
    it("xrp: empty string clears the tag instead of applying 0", () => {
      expect(applyMemoToTransaction("xrp", "")).toEqual({ tag: undefined });
    });

    it("casper: empty string clears the memo", () => {
      expect(applyMemoToTransaction("casper", "")).toEqual({
        transferId: undefined,
        memoType: "transferId",
        memoValue: undefined,
      });
    });

    it("solana: empty string clears the memo", () => {
      expect(applyMemoToTransaction("solana", "")).toEqual({
        memoType: "TEXT",
        memoValue: "",
      });
    });

    it("cosmos: empty string clears memoType/memoValue", () => {
      expect(applyMemoToTransaction("cosmos", "")).toEqual({
        memoType: null,
        memoValue: undefined,
      });
    });

    it("stacks: empty string clears memo/memoType/memoValue", () => {
      expect(applyMemoToTransaction("stacks", "")).toEqual({
        memo: undefined,
        memoType: null,
        memoValue: undefined,
      });
    });

    it("algorand: empty string clears memo/memoType/memoValue", () => {
      expect(applyMemoToTransaction("algorand", "")).toEqual({
        memo: undefined,
        memoType: null,
        memoValue: undefined,
      });
    });

    it("unknown family: empty string clears the generic memo", () => {
      expect(applyMemoToTransaction("mina", "")).toEqual({ memo: undefined });
    });

    it("ton: empty string keeps the comment text an empty string, not undefined", () => {
      expect(
        applyMemoToTransaction("ton", "", undefined, { comment: { isEncrypted: false, text: "" } }),
      ).toEqual({ comment: { isEncrypted: false, text: "" } });
    });
  });

  describe("non-empty values are applied per family", () => {
    it("xrp: numeric tag", () => {
      expect(applyMemoToTransaction("xrp", "123")).toEqual({ tag: 123 });
    });

    it("casper: sets transferId/memoType/memoValue", () => {
      expect(applyMemoToTransaction("casper", "42")).toEqual({
        transferId: "42",
        memoType: "transferId",
        memoValue: "42",
      });
    });

    it("stellar: forwards value and type", () => {
      expect(applyMemoToTransaction("stellar", "hello", "MEMO_TEXT")).toEqual({
        memoValue: "hello",
        memoType: "MEMO_TEXT",
      });
    });

    it("cosmos: sets memoType/memoValue, ignoring any incoming type (no type selector exists)", () => {
      expect(applyMemoToTransaction("cosmos", "hello")).toEqual({
        memoType: "text",
        memoValue: "hello",
      });
    });

    it("stacks: sets memo for the legacy bridge and memoType/memoValue for the generic one", () => {
      expect(applyMemoToTransaction("stacks", "1234")).toEqual({
        memo: "1234",
        memoType: "memo",
        memoValue: "1234",
      });
    });

    it("algorand: sets memo for the legacy bridge and the note memoType/memoValue for the generic one", () => {
      expect(applyMemoToTransaction("algorand", "hello")).toEqual({
        memo: "hello",
        memoType: "note",
        memoValue: "hello",
      });
    });

    it("unknown family: generic memo", () => {
      expect(applyMemoToTransaction("mina", "note")).toEqual({ memo: "note" });
    });
  });
});

describe("buildRecipientTransactionPatch", () => {
  it("applies a generic recipient address", () => {
    expect(
      buildRecipientTransactionPatch({ family: "cosmos" }, { address: "cosmos1abc123" }),
    ).toEqual({
      recipient: "cosmos1abc123",
    });
  });

  it("applies memo through the family memo registry", () => {
    expect(
      buildRecipientTransactionPatch(
        { family: "solana" },
        { address: "solana-address", memo: { value: "solana memo" } },
      ),
    ).toEqual({
      recipient: "solana-address",
      memoType: "TEXT",
      memoValue: "solana memo",
    });
  });

  it("keeps ton comment text a string when the memo is left untouched", () => {
    expect(
      buildRecipientTransactionPatch(
        { family: "ton", comment: { isEncrypted: false, text: "" } },
        { address: "ton-address", memo: { value: "", type: undefined } },
      ),
    ).toEqual({
      recipient: "ton-address",
      comment: { isEncrypted: false, text: "" },
    });
  });

  it("applies a valid destination tag through the memo registry", () => {
    expect(
      buildRecipientTransactionPatch(
        { family: "xrp" },
        { address: "xrp-address", destinationTag: "12345" },
      ),
    ).toEqual({
      recipient: "xrp-address",
      tag: 12345,
    });
  });

  it("clears an empty destination tag through the memo registry", () => {
    expect(
      buildRecipientTransactionPatch(
        { family: "xrp" },
        { address: "xrp-address", destinationTag: "" },
      ),
    ).toEqual({
      recipient: "xrp-address",
      tag: undefined,
    });
  });

  it("clears a whitespace-only destination tag through the memo registry", () => {
    expect(
      buildRecipientTransactionPatch(
        { family: "xrp" },
        { address: "xrp-address", destinationTag: "   " },
      ),
    ).toEqual({
      recipient: "xrp-address",
      tag: undefined,
    });
  });

  it("ignores invalid destination tags", () => {
    expect(
      buildRecipientTransactionPatch(
        { family: "xrp" },
        { address: "xrp-address", destinationTag: "invalid" },
      ),
    ).toEqual({
      recipient: "xrp-address",
    });
  });
});

describe("Cosmos memo survives shared intent construction end to end", () => {
  const account = { currency: { name: "cosmos", units: [{}] } } as Account;

  it("carries a memo from a UI write-site patch through to the crafted message params", () => {
    const transaction = {
      family: "cosmos",
      ...cosmosMemoPatch("pay invoice 42"),
    } as unknown as GenericTransaction;

    const intent = transactionToIntent(account, transaction);
    expect(intent.memo).toEqual({ type: "string", kind: "text", value: "pay invoice 42" });

    const params = intentToMessageParams(intent, "cosmos", "uatom");
    expect(params.memo).toBe("pay invoice 42");
  });

  it("resolves to no memo, not an empty-string memo, when the field is cleared", () => {
    const transaction = {
      family: "cosmos",
      ...cosmosMemoPatch(undefined),
    } as unknown as GenericTransaction;

    const intent = transactionToIntent(account, transaction);
    expect(intent.memo).toEqual({ type: "none" });

    const params = intentToMessageParams(intent, "cosmos", "uatom");
    expect(params.memo).toBe("");
  });
});

describe("Stacks memo survives shared intent construction end to end", () => {
  const account = { currency: { name: "stacks", units: [{}] } } as Account;

  it("turns a UI write-site patch into the memo-kind StringMemo coin-stacks reads", () => {
    const transaction = {
      family: "stacks",
      ...stacksMemoPatch("1234"),
    } as unknown as GenericTransaction;

    expect(transactionToIntent(account, transaction).memo).toEqual({
      type: "string",
      kind: "memo",
      value: "1234",
    });
  });

  it("resolves to no memo when the field is cleared", () => {
    const transaction = {
      family: "stacks",
      ...stacksMemoPatch(undefined),
    } as unknown as GenericTransaction;

    expect(transactionToIntent(account, transaction).memo).toEqual({ type: "none" });
  });

  it("still yields the StringMemo after a raw serialization round trip", async () => {
    const transaction = {
      family: "stacks",
      amount: new BigNumber(1000),
      recipient: "SP1abc",
      useAllAmount: false,
      ...stacksMemoPatch("1234"),
    } as unknown as Transaction;

    const raw = JSON.parse(JSON.stringify(await toTransactionRaw(transaction)));
    const restored = (await fromTransactionRaw(raw)) as unknown as GenericTransaction;

    expect(transactionToIntent(account, restored).memo).toEqual({
      type: "string",
      kind: "memo",
      value: "1234",
    });
  });
});

describe("Algorand memo survives shared intent construction end to end", () => {
  const account = { currency: { name: "algorand", units: [{}] } } as Account;

  it("turns a UI write-site patch into the note-kind StringMemo coin-algorand reads", () => {
    const transaction = {
      family: "algorand",
      ...algorandMemoPatch("hello"),
    } as unknown as GenericTransaction;

    expect(transactionToIntent(account, transaction).memo).toEqual({
      type: "string",
      kind: "note",
      value: "hello",
    });
  });

  it("resolves to no memo when the field is cleared", () => {
    const transaction = {
      family: "algorand",
      ...algorandMemoPatch(undefined),
    } as unknown as GenericTransaction;

    expect(transactionToIntent(account, transaction).memo).toEqual({ type: "none" });
  });

  it("still yields the StringMemo and the legacy memo after a raw serialization round trip", async () => {
    const transaction = {
      family: "algorand",
      mode: "send",
      amount: new BigNumber(1000),
      recipient: "ALGORAND_RECIPIENT",
      fees: null,
      assetId: undefined,
      useAllAmount: false,
      ...algorandMemoPatch("hello"),
    } as unknown as Transaction;

    const raw = JSON.parse(JSON.stringify(await toTransactionRaw(transaction)));
    const restored = (await fromTransactionRaw(raw)) as unknown as GenericTransaction & {
      memo?: string;
    };

    expect(restored.memo).toBe("hello");
    expect(transactionToIntent(account, restored).memo).toEqual({
      type: "string",
      kind: "note",
      value: "hello",
    });
  });
});
