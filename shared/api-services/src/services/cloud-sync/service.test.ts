import { defineApiServices } from "../../compose";
import { cloudSyncApi } from "./api";
import { cloudSyncService } from "./service";

const common = { ledgerClientVersion: "test" };

describe("cloudSyncService", () => {
  it("registers the Cloud Sync api", () => {
    expect(cloudSyncService().api).toBe(cloudSyncApi);
  });

  it("adds nothing to the extraArgument", () => {
    expect(defineApiServices([cloudSyncService()]).createExtra(common)).toEqual({});
  });
});
