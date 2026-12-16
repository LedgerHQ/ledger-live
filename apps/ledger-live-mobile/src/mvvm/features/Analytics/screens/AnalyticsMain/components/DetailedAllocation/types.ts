import type { DonutSegment } from "@ledgerhq/lumen-ui-rnative/visualization";
import type { DistributionItem } from "LLM/features/Analytics/types/distribution";

export type AllocationCurrency = DistributionItem["currency"];

export type AllocationRow = Readonly<{
  id: string;
  name: string;
  currency: AllocationCurrency | undefined;
  percentLabel: string;
  description: string;
  formattedCountervalue: string;
}>;

export type AllocationCenter = Readonly<{
  label: string;
  percentLabel: string;
  onPress: (() => void) | undefined;
}>;

export type DetailedAllocationProps = Readonly<{
  isOpen: boolean;
  onClose: () => void;
}>;

export type DetailedAllocationViewModelProps = Pick<DetailedAllocationProps, "onClose">;

export type DetailedAllocationViewModelResult = Readonly<{
  title: string;
  rows: AllocationRow[];
  segments: DonutSegment[];
  assetsCount: number;
  hideNetwork: boolean;
  activeId: string | null;
  centers: ReadonlyMap<string, AllocationCenter>;
  isOthersPageOpen: boolean;
  othersRows: AllocationRow[];
  onActiveIdChange: (id: string | null) => void;
  onRowPress: (row: AllocationRow) => void;
  onOthersRowPress: (row: AllocationRow) => void;
  onBack: () => void;
  onClose: () => void;
  onModalHide: () => void;
}>;

export type DetailedAllocationViewProps = DetailedAllocationViewModelResult &
  Pick<DetailedAllocationProps, "isOpen">;
