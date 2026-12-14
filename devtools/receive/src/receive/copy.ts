export const copy = {
  flagTitle: "Feature flag",
  flagDescription: "newReceiveFlow: routes every receive entry point to the new flow.",
  flagEnabled: "Enabled",
  excludedCurrencyIds: "Excluded currency ids",
  excludedCurrencyIdsPlaceholder: "bitcoin, ethereum",
  apply: "Apply",
  triggerTitle: "Receive list",
  triggerDescription: "Opens receive on an account, or from the asset selection.",
  pickAsset: "Pick an asset",
  noAsset: "No account yet: pick an asset to add one.",
  deeplinkTitle: "Deeplink",
  deeplinkDescription: "Fires a receive deeplink as the OS would.",
  deeplinkLabel: "URL",
  openDeeplink: "Open",
  invalidDeeplink: "Not a valid URL.",
  verifyHintTitle: "Verify hint",
  verifyHintDescription:
    "The popover pointing at Verify, shown once on the address screen. Off once the user dismissed it or verified.",
  verifyHintShown: "Show the hint on the next receive",
} as const;

export const DEFAULT_RECEIVE_DEEPLINK = "ledgerwallet://receive?currency=ethereum";

export const parseCurrencyIds = (value: string): readonly string[] =>
  value
    .split(",")
    .map(id => id.trim())
    .filter(Boolean);
