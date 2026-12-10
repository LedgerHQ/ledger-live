import { isHistoryEntry } from "./utils";

describe("isHistoryEntry", () => {
  it("accepts number fields", () => {
    expect(
      isHistoryEntry({ epoch: 5, stakeHistory: { effective: 1, activating: 2, deactivating: 3 } }),
    ).toBe(true);
  });

  it("accepts the bigint fields of the Kit RPC", () => {
    expect(
      isHistoryEntry({
        epoch: 5n,
        stakeHistory: { effective: 1n, activating: 2n, deactivating: 3n },
      }),
    ).toBe(true);
  });

  it("rejects a string field", () => {
    expect(
      isHistoryEntry({
        epoch: 5,
        stakeHistory: { effective: "1", activating: 2, deactivating: 3 },
      }),
    ).toBe(false);
  });
});
