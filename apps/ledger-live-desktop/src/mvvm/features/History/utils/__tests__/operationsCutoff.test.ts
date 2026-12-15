import { AccountUUIDSchema } from "@domain/entity-account";
import type { OperationTableItem } from "../../types";
import { operationsCutoff, withinCutoff } from "../operationsCutoff";

const btc = AccountUUIDSchema.parse("5f0f1f1e-9e3a-5b8c-8d1a-3c2b1a0f9e8d");
const eth = AccountUUIDSchema.parse("6a1b2c3d-4e5f-5a6b-9c7d-8e9f0a1b2c3d");

function item(date: string, isPending = false): OperationTableItem {
  return { date: new Date(date), isPending } as OperationTableItem;
}

describe("operationsCutoff", () => {
  it("should not hold anything back when no account has a next page, as with FullSync", () => {
    expect(
      operationsCutoff([
        { accountUUID: btc, hasMore: false, oldestLoadedAt: Date.parse("2026-03-01") },
        { accountUUID: eth, hasMore: false, oldestLoadedAt: Date.parse("2026-11-01") },
      ]),
    ).toEqual({ cutoff: undefined, frontier: [] });
  });

  it("should cut at the newest oldest-loaded date among accounts with more", () => {
    expect(
      operationsCutoff([
        { accountUUID: btc, hasMore: true, oldestLoadedAt: Date.parse("2026-03-01") },
        { accountUUID: eth, hasMore: true, oldestLoadedAt: Date.parse("2026-11-01") },
      ]),
    ).toEqual({ cutoff: Date.parse("2026-11-01"), frontier: [eth] });
  });

  it("should ignore a finished account even if it reaches further back", () => {
    expect(
      operationsCutoff([
        { accountUUID: btc, hasMore: false, oldestLoadedAt: Date.parse("2026-11-01") },
        { accountUUID: eth, hasMore: true, oldestLoadedAt: Date.parse("2026-03-01") },
      ]),
    ).toEqual({ cutoff: Date.parse("2026-03-01"), frontier: [eth] });
  });

  it("should hold everything back while an account with more has nothing loaded", () => {
    const { cutoff, frontier } = operationsCutoff([
      { accountUUID: btc, hasMore: true, oldestLoadedAt: undefined },
      { accountUUID: eth, hasMore: true, oldestLoadedAt: Date.parse("2026-03-01") },
    ]);

    expect(frontier).toEqual([btc]);
    expect(withinCutoff([item("2026-12-01")], cutoff)).toEqual([]);
  });
});

describe("withinCutoff", () => {
  it("should keep pending rows and rows at or after the cutoff", () => {
    const pending = item("2026-01-01", true);
    const recent = item("2026-11-02");
    const atCutoff = item("2026-11-01");
    const older = item("2026-10-01");

    expect(withinCutoff([pending, recent, atCutoff, older], Date.parse("2026-11-01"))).toEqual([
      pending,
      recent,
      atCutoff,
    ]);
  });

  it("should keep every row without a cutoff", () => {
    const rows = [item("2026-11-02"), item("2026-10-01")];

    expect(withinCutoff(rows, undefined)).toBe(rows);
  });
});
