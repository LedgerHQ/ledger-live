import { AccountTronResourcesSchema, ResourceUnitsSchema } from "./schema";
import { mockAccountTronResources } from "./schema.mock";

describe("AccountTronResourcesSchema", () => {
  it("accepts energy and bandwidth as non-negative integer strings", () => {
    const resources = mockAccountTronResources({ energy: "0", bandwidth: "1500" });

    expect(AccountTronResourcesSchema.parse(resources)).toEqual(resources);
  });

  it.each(["-1", "1.5", "", "abc", "1e3", " 1"])("rejects the resource units %p", value => {
    expect(ResourceUnitsSchema.safeParse(value).success).toBe(false);
  });

  it("rejects resources with a missing field", () => {
    expect(AccountTronResourcesSchema.safeParse({ energy: "1" }).success).toBe(false);
  });

  it("accepts Tron power, votes and a pending reward in sun", () => {
    const resources = mockAccountTronResources({
      tronPower: 5,
      votes: [
        { address: "TA", voteCount: 2, name: "SR A" },
        { address: "TB", voteCount: 3 },
      ],
      unwithdrawnReward: "0",
    });

    expect(AccountTronResourcesSchema.parse(resources)).toEqual(resources);
  });

  it("accepts the dates of the last vote and of the last reward claim", () => {
    const resources = mockAccountTronResources({
      lastVotedDate: "2026-03-01T10:00:00.000Z",
      lastWithdrawnRewardDate: "2026-03-02T10:00:00.000Z",
    });

    expect(AccountTronResourcesSchema.parse(resources)).toEqual(resources);
  });

  it("accepts resources without any date", () => {
    expect(AccountTronResourcesSchema.safeParse(mockAccountTronResources()).success).toBe(true);
  });

  it("rejects a date that is not an ISO datetime", () => {
    const resources = { ...mockAccountTronResources(), lastVotedDate: "yesterday" };

    expect(AccountTronResourcesSchema.safeParse(resources).success).toBe(false);
  });

  it.each([-1, 1.5])("rejects the Tron power %p", tronPower => {
    const resources = { ...mockAccountTronResources(), tronPower };

    expect(AccountTronResourcesSchema.safeParse(resources).success).toBe(false);
  });

  it.each([
    { address: "", voteCount: 1 },
    { address: "TA", voteCount: -1 },
    { address: "TA", voteCount: 0.5 },
    { address: "TA", voteCount: 1, name: "" },
  ])("rejects the vote %p", vote => {
    const resources = { ...mockAccountTronResources(), votes: [vote] };

    expect(AccountTronResourcesSchema.safeParse(resources).success).toBe(false);
  });

  it.each(["-1", "1.5", "abc"])("rejects the pending reward %p", unwithdrawnReward => {
    const resources = { ...mockAccountTronResources(), unwithdrawnReward };

    expect(AccountTronResourcesSchema.safeParse(resources).success).toBe(false);
  });
});
