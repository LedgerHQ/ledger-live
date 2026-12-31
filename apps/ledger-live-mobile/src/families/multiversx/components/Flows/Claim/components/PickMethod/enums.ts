enum TransactionMethodEnum {
  compoundReward = "compoundReward",
  claimReward = "claimReward",
}

// The copy keys still use the legacy mode names
const copyKeys: Record<string, string> = {
  [TransactionMethodEnum.claimReward]: "claimRewards",
  [TransactionMethodEnum.compoundReward]: "reDelegateRewards",
};

export { TransactionMethodEnum, copyKeys };
