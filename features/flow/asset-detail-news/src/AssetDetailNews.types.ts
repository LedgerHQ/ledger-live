export type AssetDetailNewsContent = Readonly<{
  /** False until the section knows what it shows: no asset id, loading, or flag off. */
  isLoaded: boolean;
  newsCount: number;
}>;

export type AssetDetailNewsProps = Readonly<{
  /** CoinGecko id of the asset; the section stays hidden without it. */
  marketId?: string;
  /** Ledger currency id of the asset, sent as `asset` with the click events. */
  currencyId?: string;
  /** Called when the content changes; keep it stable. */
  onContentChange?: (content: AssetDetailNewsContent) => void;
}>;
