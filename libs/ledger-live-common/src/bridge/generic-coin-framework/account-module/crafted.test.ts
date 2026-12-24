import type { CraftedAccountTransaction } from "@ledgerhq/account-module-framework";
import { fromCraftedRaw, toCraftedRaw } from "./crafted";

describe("crafted transaction on a signed operation", () => {
  const crafted: CraftedAccountTransaction = {
    transaction: "unsigned",
    details: { fee: 5n },
    operation: {
      id: "",
      hash: "",
      type: "OUT",
      value: 105n,
      fee: 5n,
      asset: { type: "native" },
      senders: ["me"],
      recipients: ["other"],
      memo: { type: "map", memos: new Map([["destinationTag", "12"]]) },
      block: null,
      date: new Date("2026-01-01"),
      failed: false,
      optimistic: true,
      details: { sequence: "3" },
    },
  };

  it("is read back from JSON with what the broadcast needs", () => {
    const raw = JSON.parse(JSON.stringify(toCraftedRaw(crafted)));
    const { transaction, operation } = crafted;
    expect(fromCraftedRaw(raw)).toEqual({ transaction, operation });
  });
});
