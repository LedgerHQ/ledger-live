export const CLAIM_PROPERTIES = {
  flow: "stake",
  action: "claim_rewards",
  currency: "ADA",
} as const;

export const CLAIM_PAGE = "ClaimRewardsFlowModal";

export const CLAIM_CATEGORIES = {
  prepare: "Cardano prepare claim rewards",
  execute: "Cardano claim rewards",
} as const;
