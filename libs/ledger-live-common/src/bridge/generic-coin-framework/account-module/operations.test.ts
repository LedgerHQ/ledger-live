import type { AccountOperation } from "@ledgerhq/account-module-framework";
import { isInBlock } from "./operations";

const date = new Date("2026-12-15T00:00:00Z");
const block = { height: 212, hash: "block", time: date };

const operation = (fields: Partial<AccountOperation>): AccountOperation =>
  ({
    id: "op",
    hash: "tx",
    type: "OUT",
    senders: [],
    recipients: [],
    value: 1n,
    fee: 0n,
    asset: { type: "native" },
    date,
    failed: false,
    block,
    ...fields,
  }) as AccountOperation;

describe("isInBlock", () => {
  it("lists an operation in a block", () => {
    expect(isInBlock(operation({}))).toBe(true);
  });

  it("leaves out an operation in the mempool", () => {
    expect(isInBlock(operation({ block: null }))).toBe(false);
  });

  it("leaves out an operation broadcast and not seen", () => {
    expect(isInBlock(operation({ block: null, optimistic: true }))).toBe(false);
  });

  it("leaves out an optimistic operation even when it carries a block", () => {
    expect(isInBlock(operation({ optimistic: true }))).toBe(false);
  });
});
