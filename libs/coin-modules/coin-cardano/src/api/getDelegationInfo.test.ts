import network from "@ledgerhq/live-network/network";
import { cardanoCoinConfig as config } from "../fixtures/config";
import type { APIDelegation } from "./api-types";
import { getDelegationInfo } from "./getDelegationInfo";

jest.mock("@ledgerhq/live-network/network");

const delegation = (over: Partial<APIDelegation>): APIDelegation => ({
  deposit: "2000000",
  stakeHex: "e1" + "22".repeat(28),
  status: true,
  stake: "0",
  rewardsAvailable: "5",
  rewardsWithdrawn: "0",
  poolInfo: { poolId: "pool", name: "Pool name", ticker: "POOL" },
  dRepInfo: undefined,
  ...over,
});

const respondWith = (data: APIDelegation) =>
  jest.mocked(network).mockResolvedValue({ data: { delegation: data } } as never);

describe("getDelegationInfo", () => {
  it("keeps the DRep name apart from the pool name", async () => {
    respondWith(delegation({ dRepInfo: { hex: "22", givenName: "Army of Spies" } }));

    expect(await getDelegationInfo(config, "key")).toMatchObject({
      name: "Pool name",
      dRepHex: "22",
      dRepName: "Army of Spies",
    });
  });

  it.each([
    ["no givenName", { hex: "3" }],
    ["an empty givenName", { hex: "3", givenName: "" }],
  ])("leaves the DRep name out for a DRep with %s", async (_name, dRepInfo) => {
    respondWith(delegation({ dRepInfo }));

    const result = await getDelegationInfo(config, "key");

    expect(result).toMatchObject({ name: "Pool name", dRepHex: "3" });
    expect(result).not.toHaveProperty("dRepName");
  });

  it("leaves the DRep fields out without a vote delegation", async () => {
    respondWith(delegation({}));

    const result = await getDelegationInfo(config, "key");

    expect(result?.dRepHex).toBeUndefined();
    expect(result).not.toHaveProperty("dRepName");
  });
});
