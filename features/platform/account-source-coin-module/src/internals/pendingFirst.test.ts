import type { AccountOperation } from "@ledgerhq/account-module-framework";
import { withoutPendingOperations, withPendingOperations } from "./pendingFirst";

const BLOCK = { height: 100, hash: "0xblock", time: new Date("2026-01-01T00:00:00.000Z") };

const operation = (id: string, hash: string, confirmed: boolean): AccountOperation => ({
  id,
  hash,
  type: "OUT",
  value: 1n,
  fee: 0n,
  asset: { type: "native" },
  senders: ["0xabc"],
  recipients: ["0xdef"],
  block: confirmed ? BLOCK : null,
  date: new Date("2026-01-01T00:00:00.000Z"),
  failed: false,
});

describe("withPendingOperations", () => {
  it("adds the pending operations of a transaction the page holds only in part", () => {
    const nativeRow = operation("0xh-FEES", "0xh", false);
    const tokenRow = operation("0xh-erc20-0-OUT", "0xh", false);

    const page = withPendingOperations({ items: [nativeRow] }, [nativeRow, tokenRow]);

    expect(page.items.map(({ id }) => id)).toEqual(["0xh-erc20-0-OUT", "0xh-FEES"]);
  });

  it("leaves out the pending operations of a transaction the page holds confirmed", () => {
    const confirmed = operation("0xh-OUT", "0xh", true);
    const optimistic = operation("0xh-optimistic", "0xh", false);

    const page = withPendingOperations({ items: [confirmed] }, [optimistic]);

    expect(page.items).toEqual([confirmed]);
  });
});

describe("withoutPendingOperations", () => {
  it("keeps the confirmed operations of a later page", () => {
    const confirmed = operation("0xa-OUT", "0xa", true);

    const page = withoutPendingOperations({
      items: [operation("0xb-OUT", "0xb", false), confirmed],
      next: "3",
    });

    expect(page).toEqual({ items: [confirmed], next: "3" });
  });
});
