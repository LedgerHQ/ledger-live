export const AVATAR_ICON_IDS = [
  "user",
  "basketball",
  "beer",
  "billiard",
  "cherry",
  "chess",
  "dog",
  "duck",
  "frog",
  "hammer",
  "horseshoe",
  "icecream",
  "skull",
] as const;

export const AVATAR_COLOR_IDS = ["black", "blue", "green", "purple", "white", "yellow"] as const;

export const DEFAULT_AVATAR_ICON_ID = "user" satisfies (typeof AVATAR_ICON_IDS)[number];
export const DEFAULT_AVATAR_COLOR_ID = "black" satisfies (typeof AVATAR_COLOR_IDS)[number];
