import type { CraftedAccountTransaction } from "@ledgerhq/account-module-framework";
import { CraftedNotReadableError, decodeCrafted, encodeCrafted } from "./craftedCodec";

const crafted = {
  transaction: "psbt",
  details: { inputs: [{ value: 1_000n }], skipped: undefined },
  operation: { id: "pending", value: 900n, date: new Date("2026-12-18T10:00:00.000Z") },
} as unknown as CraftedAccountTransaction;

describe("crafted codec", () => {
  it("round-trips bigints and dates through JSON text", () => {
    const decoded = decodeCrafted(JSON.parse(JSON.stringify(encodeCrafted(crafted))));

    expect(decoded).toEqual({
      transaction: "psbt",
      details: { inputs: [{ value: 1_000n }] },
      operation: { id: "pending", value: 900n, date: new Date("2026-12-18T10:00:00.000Z") },
    });
  });

  it("round-trips a Map, such as a memo map", () => {
    const memos = new Map([["destinationTag", "1234"]]);
    const withMap = { ...crafted, details: { memo: { type: "map", memos } } };

    const decoded = decodeCrafted(
      JSON.parse(JSON.stringify(encodeCrafted(withMap as unknown as CraftedAccountTransaction))),
    );

    expect(decoded.details).toEqual({ memo: { type: "map", memos } });
  });

  it("refuses JSON without a transaction", () => {
    expect(() => decodeCrafted({ operation: {} })).toThrow(CraftedNotReadableError);
    expect(() => decodeCrafted(null)).toThrow(CraftedNotReadableError);
  });
});
