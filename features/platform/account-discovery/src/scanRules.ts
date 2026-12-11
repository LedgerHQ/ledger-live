export type ScanRules = {
  /** `KEYCHAIN_OBSERVABLE_RANGE`: a floor for every mode's gap limit. */
  readonly keychainObservableRange?: number;
  /** `SHOW_LEGACY_NEW_ACCOUNT`: offer a new account in the legacy "" mode. */
  readonly showLegacyNewAccount?: boolean;
  /** `SCAN_FOR_INVALID_PATHS`: also scan the modes marked `isInvalid`. */
  readonly scanForInvalidPaths?: boolean;
};
