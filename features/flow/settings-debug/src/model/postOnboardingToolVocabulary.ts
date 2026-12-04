export const POST_ONBOARDING_TOOL_DEVICES = ["stax", "europa", "apex"] as const;

/** The devices the post-onboarding hub has actions for. */
export type PostOnboardingToolDevice = (typeof POST_ONBOARDING_TOOL_DEVICES)[number];

export const POST_ONBOARDING_TOOL_RECOVER_STATES = [
  "noSubscription",
  "inProgress",
  "complete",
] as const;

/** The Ledger Recover subscription the tool can fake. */
export type PostOnboardingToolRecoverState = (typeof POST_ONBOARDING_TOOL_RECOVER_STATES)[number];
