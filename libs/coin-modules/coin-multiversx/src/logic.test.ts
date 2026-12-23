import { toMultiversXMode } from "./logic";

describe("toMultiversXMode", () => {
  it.each([
    [undefined, "send"],
    ["send", "send"],
    ["delegate", "delegate"],
    ["undelegate", "unDelegate"],
    ["claimReward", "claimRewards"],
    ["compoundReward", "reDelegateRewards"],
    ["withdraw", "withdraw"],
  ])("translates the generic mode %s to %s", (mode, expected) => {
    expect(toMultiversXMode(mode)).toBe(expected);
  });

  it.each(["unDelegate", "claimRewards", "reDelegateRewards"])("keeps %s as it is", mode => {
    expect(toMultiversXMode(mode)).toBe(mode);
  });

  it.each(["swap", "redelegate"])("knows no %s mode", mode => {
    expect(toMultiversXMode(mode)).toBeUndefined();
  });
});
