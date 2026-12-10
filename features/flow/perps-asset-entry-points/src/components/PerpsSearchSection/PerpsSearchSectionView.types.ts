export type PerpsSearchSectionItem = Readonly<{
  id: string;
  ticker: string;
  leverageLabel: string;
}>;

export type PerpsSearchSectionViewProps = Readonly<{
  title: string;
  items: readonly PerpsSearchSectionItem[];
  onOpenAll: () => void;
  onOpenAsset: (assetId: string) => void;
}>;
