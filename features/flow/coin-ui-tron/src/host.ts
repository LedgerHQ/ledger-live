export type TronSuperRepresentative = Readonly<{
  address: string;
  /** 0-based position in the Super Representatives list of the network. */
  rank: number;
}>;

/** Tron network data only the app can load, everything generic comes from `useCoinUIHost()`. */
export type TronCoinUIHost = {
  useSuperRepresentatives(): ReadonlyArray<TronSuperRepresentative>;
};
