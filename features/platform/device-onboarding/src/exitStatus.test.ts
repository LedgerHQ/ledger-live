import { isExitDeferredToHost } from "./exitStatus";

describe("isExitDeferredToHost", () => {
  it("defers the exit of an unseeded device that completed", () => {
    expect(isExitDeferredToHost("completed", { onboardedOnEntry: false })).toBe(true);
  });

  it("does not defer the exit of a seeded device", () => {
    expect(isExitDeferredToHost("completed", { onboardedOnEntry: true })).toBe(false);
  });

  it("defers the exit of a seeded device that offers Ledger Sync when the host shows the offer", () => {
    expect(
      isExitDeferredToHost(
        "offerLedgerSync",
        { onboardedOnEntry: true },
        { defersSyncOffer: true },
      ),
    ).toBe(true);
  });

  it("leaves the Ledger Sync offer to the app unless the host shows it", () => {
    expect(isExitDeferredToHost("offerLedgerSync", { onboardedOnEntry: true })).toBe(false);
  });

  it("does not defer a quit", () => {
    expect(isExitDeferredToHost("userQuit", { onboardedOnEntry: false })).toBe(false);
  });
});
