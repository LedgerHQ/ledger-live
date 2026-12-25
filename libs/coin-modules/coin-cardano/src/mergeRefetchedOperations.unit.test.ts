import type { Operation } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { mergeRefetchedOperations } from "./mergeRefetchedOperations";

const op = (id: string, hash: string, day: number) =>
  ({ id, hash, date: new Date(2026, 0, day) }) as Operation;

describe("mergeRefetchedOperations", () => {
  it("drops a stored operation whose hash is refetched under another id", () => {
    const stored = [op("tx1-OUT", "tx1", 2), op("tx0-IN", "tx0", 1)];
    const fetched = [op("tx1-FEES", "tx1", 2)];

    const merged = mergeRefetchedOperations(stored, fetched, ["tx1"]);

    expect(merged.map(({ id }) => id)).toEqual(["tx1-FEES", "tx0-IN"]);
  });

  it("drops a stored operation whose hash is refetched without producing any operation", () => {
    const stored = [op("tx1-OUT", "tx1", 2), op("tx0-IN", "tx0", 1)];

    const merged = mergeRefetchedOperations(stored, [], ["tx1"]);

    expect(merged.map(({ id }) => id)).toEqual(["tx0-IN"]);
  });

  it("keeps the stored operations whose hash is not refetched", () => {
    const stored = [op("tx1-OUT", "tx1", 2), op("tx0-IN", "tx0", 1)];

    const merged = mergeRefetchedOperations(stored, [], ["other"]);

    expect(merged).toEqual(stored);
  });

  it("keeps a refetched operation with the same id and keeps the older fetched ones", () => {
    const stored = [op("tx1-IN", "tx1", 3)];
    const fetched = [op("tx1-IN", "tx1", 3), op("tx0-IN", "tx0", 1)];

    const merged = mergeRefetchedOperations(stored, fetched, ["tx1", "tx0"]);

    expect(merged.map(({ id }) => id)).toEqual(["tx1-IN", "tx0-IN"]);
  });

  it("returns the fetched operation when only its vote target differs", () => {
    const stored = [{ ...op("tx1-DELEGATE", "tx1", 2), extra: {} }];
    const fetched = [
      { ...op("tx1-DELEGATE", "tx1", 2), extra: { voteTarget: { type: "noConfidence" } } },
    ];

    const merged = mergeRefetchedOperations(stored, fetched, ["tx1"]);

    expect(merged).toEqual(fetched);
  });

  it("keeps the stored memo when a refetched operation only lacks it", () => {
    const stored = [{ ...op("tx1-IN", "tx1", 2), extra: { memo: "hello" } }];
    const fetched = [{ ...op("tx1-IN", "tx1", 2), extra: {} }];

    const merged = mergeRefetchedOperations(stored, fetched, ["tx1"]);

    expect(merged).toEqual(stored);
  });

  it("returns the fetched sub operations when a refetched operation keeps its id and value", () => {
    const subOperation = (id: string, value: number) =>
      ({ id, value: new BigNumber(value) }) as Operation;
    const stored = [
      {
        ...op("tx1-OUT", "tx1", 2),
        value: new BigNumber(5),
        subOperations: [subOperation("sub-old", 10)],
      },
    ];
    const fetched = [
      {
        ...op("tx1-OUT", "tx1", 2),
        value: new BigNumber(5),
        subOperations: [subOperation("sub-new", 4)],
      },
    ];

    const merged = mergeRefetchedOperations(stored, fetched, ["tx1"]);

    expect(merged[0].subOperations).toEqual(fetched[0].subOperations);
  });
});
