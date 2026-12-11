export type SwapToolProps = Readonly<{
  /** Ids of the swap providers turned off. */
  disabledProviders: readonly string[];
  onDisabledProvidersChange: (providers: readonly string[]) => void;
}>;
