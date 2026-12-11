import type { DonutSegment } from "@ledgerhq/lumen-ui-rnative/visualization";

export type AllocationCardProps = Readonly<{
  screenName: string;
  onPress: () => void;
}>;

export type AllocationCardViewModelResult = Readonly<{
  segments: DonutSegment[];
  assetsCount: number;
  onPress: () => void;
}>;
