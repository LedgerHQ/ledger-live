import { getMyLedgerPackageName } from "./myLedger";

describe("getMyLedgerPackageName", () => {
  it("returns the package name", () => {
    expect(getMyLedgerPackageName()).toBe("@features/flow-my-ledger");
  });
});
