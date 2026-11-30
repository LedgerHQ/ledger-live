/**
 * POC, transparent read path on the real Ledger explorer (mainnet): the balance
 * `getBalance` reads agrees with the history `listAddressTransactions` pages
 * through, and `listOperations` pages the same history. Read-only.
 */
import { createApi } from "../index";
import type { ZcashContext } from "../../config";
import { zcashDefaults } from "../../config";

jest.setTimeout(180_000);

const context: ZcashContext = {
  config: async () => zcashDefaults.zcash as never,
  logger: () => {},
};
const api = createApi("zcash");
const ADDRESS = "t1K5hvUDrGU88N2KHhHh4nJPehAGTh372vQ";

async function confirmedBalanceFromHistory(
  address: string,
): Promise<{ balance: bigint; txs: number }> {
  let received = 0n;
  let spent = 0n;
  let txs = 0;
  let cursor: string | undefined;
  do {
    const page = await api.listAddressTransactions(context, address, {
      minHeight: 0,
      ...(cursor ? { cursor } : {}),
    });
    for (const tx of page.items.filter(t => t.block !== null)) {
      txs++;
      for (const o of tx.outputs) if (o.address === address) received += BigInt(o.value);
      for (const i of tx.inputs) if (i.address === address) spent += BigInt(i.value);
    }
    cursor = page.next;
  } while (cursor);
  return { balance: received - spent, txs };
}

describe("transparent read path on the real explorer", () => {
  it("getBalance equals the confirmed history's receipts minus its spends", async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const [before] = await api.getBalance(context, ADDRESS);
      const history = await confirmedBalanceFromHistory(ADDRESS);
      const [after] = await api.getBalance(context, ADDRESS);
      if (before.value !== after.value) continue; // a block landed meanwhile
      expect(history.txs).toBeGreaterThan(500);
      expect(history.balance).toBe(after.value);
      expect(after.pool).toBe("transparent");
      return;
    }
    throw new Error("the balance kept moving during the check");
  });

  it("listOperations pages the confirmed history with the explorer cursor", async () => {
    const first = await api.listOperations(context, ADDRESS, { minHeight: 0, limit: 50 });
    const second = await api.listOperations(context, ADDRESS, {
      minHeight: 0,
      limit: 50,
      cursor: first.next,
    });
    expect(first.items.length).toBeGreaterThan(0);
    expect(typeof first.next).toBe("string");
    const ids = new Set(first.items.map(op => op.id));
    expect(second.items.some(op => ids.has(op.id))).toBe(false);
  });
});
