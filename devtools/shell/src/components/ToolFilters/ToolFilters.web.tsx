import { SearchInput, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import type { Category } from "@devtools/registry";
import { CATEGORY_ICONS } from "../../categoryConfig";

type ToolFiltersProps = Readonly<{
  categories: readonly Category[];
  selectedCategory: Category | null;
  onSelectCategory: (category: Category) => void;
  isSearchActive: boolean;
  query: string;
  onQueryChange: (query: string) => void;
}>;

export function ToolFilters({
  categories,
  selectedCategory,
  onSelectCategory,
  isSearchActive,
  query,
  onQueryChange,
}: ToolFiltersProps) {
  return (
    <div className="flex shrink-0 flex-col gap-12 px-8 pt-8 pb-12">
      <SearchInput
        value={query}
        onChange={event => onQueryChange(event.target.value)}
        placeholder="Search tools"
        data-testid="devtools-search"
      />
      {!isSearchActive && selectedCategory && (
        <SegmentedControl
          data-testid="devtools-categories"
          selectedValue={selectedCategory}
          onSelectedChange={onSelectCategory}
          tabLayout="fit"
        >
          {categories.map(category => (
            <SegmentedControlButton key={category} value={category} icon={CATEGORY_ICONS[category]}>
              {category}
            </SegmentedControlButton>
          ))}
        </SegmentedControl>
      )}
    </div>
  );
}
