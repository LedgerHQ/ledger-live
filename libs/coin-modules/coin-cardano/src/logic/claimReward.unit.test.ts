import BigNumber from "bignumber.js";
import { CardanoNoRewardsToClaim, CardanoVoteDelegationRequired } from "../errors";
import { getClaimAccountFixture } from "../fixtures/claimReward";
import type { CardanoAccount, CardanoDelegation } from "../types";
import { getClaimedRewards, getClaimRewardAction, getClaimRewardError } from "./claimReward";

const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";

describe("getClaimRewardError", () => {
  it.each([
    ["Always Abstain", "2"],
    ["Always No Confidence", "3"],
    ["a DRep whose lookup failed", DREP_HEX],
  ])("accepts an account with rewards and %s", (_name, dRepHex) => {
    expect(getClaimRewardError(getClaimAccountFixture({ delegation: { dRepHex } }))).toBe(
      undefined,
    );
  });

  it.each<[string, Partial<CardanoDelegation>, new () => Error]>([
    ["an unregistered stake key", { status: false }, CardanoNoRewardsToClaim],
    ["no rewards", { rewards: new BigNumber(0) }, CardanoNoRewardsToClaim],
    ["negative rewards", { rewards: new BigNumber(-1) }, CardanoNoRewardsToClaim],
    ["no vote delegation", { dRepHex: undefined }, CardanoVoteDelegationRequired],
    ["a retired DRep", { dRepHex: DREP_HEX, dRepRetired: true }, CardanoVoteDelegationRequired],
  ])("refuses %s", (_name, delegation, expected) => {
    expect(getClaimRewardError(getClaimAccountFixture({ delegation }))).toBeInstanceOf(expected);
  });

  it("refuses an account without staking data", () => {
    const account = getClaimAccountFixture();
    account.cardanoResources.delegation = undefined;

    expect(getClaimRewardError(account)).toBeInstanceOf(CardanoNoRewardsToClaim);
  });
});

describe("getClaimRewardAction", () => {
  const actionOf = (
    delegation: Partial<CardanoDelegation>,
    pendingOperations: CardanoAccount["pendingOperations"] = [],
  ) => getClaimRewardAction({ ...getClaimAccountFixture({ delegation }), pendingOperations });
  const pending = [{ type: "OUT" } as CardanoAccount["pendingOperations"][number]];
  const noPool = { poolId: undefined };
  const noRewards = { rewards: new BigNumber(0) };

  it("is hidden without a pool and rewards", () => {
    expect(actionOf({ ...noPool, ...noRewards }, pending)).toBe("hidden");
  });

  it("is hidden without staking data", () => {
    const account = getClaimAccountFixture();
    account.cardanoResources.delegation = undefined;

    expect(getClaimRewardAction(account)).toBe("hidden");
  });

  it.each([
    ["rewards and no pool", { ...noPool, dRepHex: "2" }],
    ["no vote delegation", { dRepHex: undefined }],
    ["an unknown vote delegation", { dRepHex: DREP_HEX }],
  ])("is available with %s", (_name, delegation) => {
    expect(actionOf(delegation)).toBe("available");
  });

  it("reports a pool without rewards", () => {
    expect(actionOf({ poolId: "pool", ...noRewards })).toBe("noRewards");
  });

  it("reports a pending operation before the lack of rewards", () => {
    expect(actionOf({ poolId: "pool", ...noRewards }, pending)).toBe("pending");
  });
});

describe("getClaimedRewards", () => {
  it("returns the amount of a claim", () => {
    expect(getClaimedRewards({ type: "FEES", extra: { rewards: "5 ADA" } })).toBe("5 ADA");
  });

  it.each([
    ["a fee without a withdrawal", "FEES", {}],
    ["a send that also withdraws", "OUT", { rewards: "5 ADA" }],
  ] as const)("returns nothing for %s", (_name, type, extra) => {
    expect(getClaimedRewards({ type, extra })).toBe(undefined);
  });

  it("returns nothing for a failed claim", () => {
    expect(getClaimedRewards({ type: "FEES", extra: { rewards: "5 ADA" }, hasFailed: true })).toBe(
      undefined,
    );
  });
});
