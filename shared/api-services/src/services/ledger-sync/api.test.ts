import { ledgerSyncApi } from "./api";

// Captured at import time: the Ledger Sync package injects into this same api object.
const OWN_ENDPOINT_NAMES = Object.keys(ledgerSyncApi.endpoints);

describe("ledgerSyncApi", () => {
  it("should mount under the ledgerSyncApi reducer path", () => {
    expect(ledgerSyncApi.reducerPath).toBe("ledgerSyncApi");
  });

  it("should declare no endpoints of its own", () => {
    expect(OWN_ENDPOINT_NAMES).toHaveLength(0);
  });
});
