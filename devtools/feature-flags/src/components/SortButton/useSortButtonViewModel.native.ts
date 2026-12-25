import { useCallback } from "react";
import { useBottomSheetRef } from "@ledgerhq/lumen-ui-rnative";
import type { SortCategory, SortDirection } from "../../hooks";

export interface SortButtonInput {
  readonly category: SortCategory;
  readonly direction: SortDirection;
  readonly setSort: (category: SortCategory, direction: SortDirection) => void;
}

interface SortOption {
  readonly key: `${SortCategory}-${SortDirection}`;
  readonly category: SortCategory;
  readonly direction: SortDirection;
  readonly label: string;
}

const SORT_OPTIONS: readonly SortOption[] = [
  { key: "name-asc", category: "name", direction: "asc", label: "Name (A→Z)" },
  { key: "name-desc", category: "name", direction: "desc", label: "Name (Z→A)" },
  { key: "overridden-asc", category: "overridden", direction: "asc", label: "Overridden first" },
  { key: "overridden-desc", category: "overridden", direction: "desc", label: "Overridden last" },
  { key: "enabled-asc", category: "enabled", direction: "asc", label: "Enabled first" },
  { key: "enabled-desc", category: "enabled", direction: "desc", label: "Disabled first" },
];

interface SortOptionItem extends SortOption {
  readonly isActive: boolean;
}

export interface SortButtonViewProps {
  readonly sheetRef: ReturnType<typeof useBottomSheetRef>;
  readonly openSheet: () => void;
  readonly activeLabel: string;
  readonly options: readonly SortOptionItem[];
  readonly select: (option: Pick<SortOption, "category" | "direction">) => void;
}

export function useSortButtonViewModel({
  category,
  direction,
  setSort,
}: SortButtonInput): SortButtonViewProps {
  const sheetRef = useBottomSheetRef();

  const options = SORT_OPTIONS.map(option => ({
    ...option,
    isActive: option.category === category && option.direction === direction,
  }));

  const activeLabel = options.find(option => option.isActive)?.label ?? "Sort";

  const select = useCallback(
    (option: Pick<SortOption, "category" | "direction">) => {
      sheetRef.current?.dismiss();
      setSort(option.category, option.direction);
    },
    [sheetRef, setSort],
  );

  return {
    sheetRef,
    openSheet: useCallback(() => sheetRef.current?.present(), [sheetRef]),
    activeLabel,
    options,
    select,
  };
}
