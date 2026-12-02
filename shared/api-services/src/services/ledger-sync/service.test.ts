import { defineApiServices } from "../../compose";
import { ledgerSyncApi } from "./api";
import { ledgerSyncService } from "./service";

const common = { ledgerClientVersion: "test" };

describe("ledgerSyncService", () => {
  it("should register the Ledger Sync api", () => {
    expect(ledgerSyncService().api).toBe(ledgerSyncApi);
  });

  it("should add nothing to the extraArgument", () => {
    expect(defineApiServices([ledgerSyncService()]).createExtra(common)).toEqual({});
  });
});
