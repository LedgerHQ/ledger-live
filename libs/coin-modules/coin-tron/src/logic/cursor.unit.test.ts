import type { TxEndpointPage } from "../network";
import { TrongridTxInfo } from "../types";
import {
  compareTxsByTimestamp,
  formatCursor,
  pageBoundary,
  parseCursor,
  stepPast,
  walksBefore,
} from "./cursor";

const page = (rawTimestamps: number[], next?: string): TxEndpointPage => ({
  rawTimestamps,
  txs: [],
  next,
});

describe("cursor", () => {
  describe("parseCursor", () => {
    it("round-trips a timestamp", () => {
      const cursor = { timestamp: 1717419792000, onlyInternalRemains: false };
      expect(formatCursor(cursor)).toBe("1717419792000");
      expect(parseCursor(formatCursor(cursor))).toEqual(cursor);
    });

    it("round-trips a timestamp after which only internal records remain", () => {
      const cursor = { timestamp: 1717419792000, onlyInternalRemains: true };
      expect(formatCursor(cursor)).toBe("1717419792000-internal");
      expect(parseCursor(formatCursor(cursor))).toEqual(cursor);
    });

    it("reads no cursor as null", () => {
      expect(parseCursor(undefined)).toBeNull();
      expect(parseCursor("")).toBeNull();
    });

    it.each(["invalid", "12:abc", "-internal", "12-other", "-5", "1.5", "99999999999999999999"])(
      "rejects %s",
      cursor => {
        expect(() => parseCursor(cursor)).toThrow("Invalid cursor format");
      },
    );
  });

  describe("walksBefore / stepPast", () => {
    it("walks forward in time in asc order", () => {
      expect(walksBefore("asc", 1, 2)).toBe(true);
      expect(walksBefore("asc", 2, 2)).toBe(false);
      expect(stepPast("asc", 2)).toBe(3);
    });

    it("walks backward in time in desc order", () => {
      expect(walksBefore("desc", 2, 1)).toBe(true);
      expect(walksBefore("desc", 2, 2)).toBe(false);
      expect(stepPast("desc", 2)).toBe(1);
    });
  });

  describe("compareTxsByTimestamp", () => {
    const txs = [3, 1, 2].map(ts => ({ txID: `tx${ts}`, date: new Date(ts) }) as TrongridTxInfo);

    it("sorts in walk order", () => {
      expect([...txs].sort(compareTxsByTimestamp("asc")).map(t => t.txID)).toEqual([
        "tx1",
        "tx2",
        "tx3",
      ]);
      expect([...txs].sort(compareTxsByTimestamp("desc")).map(t => t.txID)).toEqual([
        "tx3",
        "tx2",
        "tx1",
      ]);
    });
  });

  describe("pageBoundary", () => {
    it("is undefined when no endpoint has a next page", () => {
      expect(pageBoundary("desc", [page([9, 7]), page([8])])).toBeUndefined();
    });

    it("ignores an endpoint that has no next page", () => {
      expect(pageBoundary("desc", [page([9, 7, 5], "next"), page([8, 6])])).toBe(5);
    });

    it("takes the earliest open end in walk order", () => {
      expect(pageBoundary("desc", [page([9, 7, 5], "next"), page([8, 6], "next")])).toBe(6);
      expect(pageBoundary("asc", [page([1, 3, 5], "next"), page([2, 4], "next")])).toBe(4);
    });

    it("ignores an endpoint whose page is empty", () => {
      expect(pageBoundary("desc", [page([], "next"), page([8, 6], "next")])).toBe(6);
    });
  });
});
