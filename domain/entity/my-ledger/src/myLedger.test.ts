import { getMyLedgerPackageName } from "./myLedger";

describe("getMyLedgerPackageName", () => {
  it("returns the package name", () => {
    expect(getMyLedgerPackageName()).toBe("@domain/entity-my-ledger");
  });
});
