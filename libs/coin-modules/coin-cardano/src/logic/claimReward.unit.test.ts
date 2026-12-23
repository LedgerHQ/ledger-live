import BigNumber from "bignumber.js";
import { CardanoNoRewardsToClaim, CardanoVoteDelegationRequired } from "../errors";
import { getClaimAccountFixture } from "../fixtures/claimReward";
import type { CardanoDelegation } from "../types";
import { getClaimRewardError } from "./claimReward";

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
