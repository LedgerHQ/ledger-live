/**
 * Live pagination walk for `getListOperations` on both new transports.
 *
 * The unit suites mock the server, so they cannot catch a `next` gate that only misbehaves once a
 * real node returns a full page whose newest entry is the cursor itself — which is what the inclusive
 * checkpoint bound guarantees on every cursor-fed request. These walk real mainnet history instead.
 */
import { type SuiResolvedContext, type SuiTransport, suiDefaults } from "../config";
import { STEADY_ACCOUNT as ACCOUNT } from "../test/fixtures";
import { makeResolvedContext } from "../test/context";
import { DEFAULT_MAX_TX_QUERY, LIST_OPERATIONS_PAGE_SIZE } from "../tuning";
import { getListOperations, getOperations } from "./sdk";

const configFor = (transport: SuiTransport): SuiResolvedContext =>
  makeResolvedContext({
    ...suiDefaults.sui,
    status: { type: "active" },
    features: { transport },
    ledgerClientVersion: "lld/2.124.0-dev",
  });

// Deliberately not a validator: `DEFAULT_LEDGER_VALIDATOR` reaches the same capped 300
// operations, but the server scans a far larger affected-address index to get there (~190s of page
// walks against the 120-180s budgets below, vs ~11s here) and failed on
// `list_transactions request deadline exceeded`.
const TRANSPORTS = ["graphql", "grpc"] as const;
const ORDERS = ["desc", "asc"] as const;

describe("getListOperations pagination (live mainnet)", () => {
  // A mock cannot prove which slice of the range the server picked, so the direction of travel is
  // only really tested here: `asc` must walk forward from the oldest, not re-read the newest window.
  it.each(TRANSPORTS.flatMap(t => ORDERS.map(o => [t, o] as const)))(
    "walks forward without repeating on %s / %s",
    async (transport, order) => {
      const config = configFor(transport);
      const seen = new Set<string>();
      let cursor: string | undefined;
      let pages = 0;

      for (let i = 0; i < 4; i++) {
        const page = await getListOperations(config, ACCOUNT, order, cursor);
        pages++;
        for (const op of page.items) {
          // A repeat means the window moved backwards or the cursor failed to advance.
          expect(seen.has(op.tx.hash)).toBe(false);
          seen.add(op.tx.hash);
        }
        if (!page.next) break;
        cursor = page.next;
      }

      expect(pages).toBeGreaterThan(1);
      expect(seen.size).toBeGreaterThan(LIST_OPERATIONS_PAGE_SIZE);
    },
    180_000,
  );

  it.each(TRANSPORTS)(
    "walks past the second page on %s",
    async transport => {
      const config = configFor(transport);
      const seen = new Set<string>();
      const pageSizes: number[] = [];
      let cursor: string | undefined;

      for (let i = 0; i < 5; i++) {
        const page = await getListOperations(config, ACCOUNT, "desc", cursor);
        pageSizes.push(page.items.length);
        for (const op of page.items) seen.add(op.tx.hash);
        if (!page.next) break;
        cursor = page.next;
      }

      // A count-based `next` gate stopped this walk at two pages.
      expect(pageSizes.length).toBeGreaterThan(2);
      expect(seen.size).toBeGreaterThan(2 * LIST_OPERATIONS_PAGE_SIZE);
    },
    120_000,
  );

  // Account sync reads history once and resumes from the newest stored operation, so a single page
  // caps the account at its newest 50 operations permanently. Only a live node proves the walk
  // continues: the depth depends on the server's own stop reason and resume cursor.
  it.each(TRANSPORTS)(
    "syncs deeper than one page on %s",
    async transport => {
      const operations = await getOperations(configFor(transport), "js:2:sui:x:", ACCOUNT);

      expect(operations.length).toBeGreaterThan(DEFAULT_MAX_TX_QUERY);
      expect(new Set(operations.map(op => op.hash)).size).toBe(operations.length);
    },
    180_000,
  );

  it.each(TRANSPORTS)(
    "emits a cursor even though the page re-delivers the previous cursor on %s",
    async transport => {
      const config = configFor(transport);

      const first = await getListOperations(config, ACCOUNT, "desc", undefined);
      expect(first.items).toHaveLength(LIST_OPERATIONS_PAGE_SIZE);
      expect(first.next).toEqual(expect.any(String));

      const cursorDigest = first.items.at(-1)!.tx.hash;
      const second = await getListOperations(config, ACCOUNT, "desc", first.next);

      // The server re-delivers the cursor's checkpoint by design and the filter drops what was already
      // emitted, so this page is deliberately short and must not repeat the cursor.
      expect(second.items.map(op => op.tx.hash)).not.toContain(cursorDigest);
      expect(second.items.length).toBeLessThan(LIST_OPERATIONS_PAGE_SIZE);
      // ...which is exactly why "does the server have more?" cannot be read off the surviving count.
      expect(second.next).toEqual(expect.any(String));
    },
    120_000,
  );
});
