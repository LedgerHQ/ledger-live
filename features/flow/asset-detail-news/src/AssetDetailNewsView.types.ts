export type AssetDetailNewsCard = Readonly<{
  url: string;
  title: string;
  source: string;
  publishedAgo: string;
  imageUrl?: string;
}>;

export type AssetDetailNewsViewProps = Readonly<{
  title: string;
  cards: readonly AssetDetailNewsCard[];
  onOpenNews: (url: string, position: number) => void;
  onPreviousNews: () => void;
  onNextNews: () => void;
}>;
