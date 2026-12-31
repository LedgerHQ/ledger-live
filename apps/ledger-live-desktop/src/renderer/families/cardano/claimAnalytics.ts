export const CLAIM_PROPERTIES = {
  flow: "stake",
  action: "claim_rewards",
  currency: "ADA",
  source: "Account Page",
} as const;

/** Screens report the currency id, events the ticker. */
export const CLAIM_SCREEN_PROPERTIES = { ...CLAIM_PROPERTIES, currency: "cardano" } as const;

export const CLAIM_CATEGORIES = {
  prepare: "Cardano prepare claim rewards",
  execute: "Cardano claim rewards",
} as const;
