import { SearchInput, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import { Grid, MenuBurger } from "@ledgerhq/lumen-ui-react/symbols";
import type { Category } from "@devtools/registry";
import { CATEGORY_ICONS } from "../../categoryConfig";
import { isToolLayout, type ToolLayout } from "../../hooks/useSessionToolLayout";

type ToolFiltersProps = Readonly<{
  categories: readonly Category[];
  selectedCategory: Category | null;
  onSelectCategory: (category: Category) => void;
  layout: ToolLayout;
  onLayoutChange: (layout: ToolLayout) => void;
  isSearchActive: boolean;
  query: string;
  onQueryChange: (query: string) => void;
}>;

export function ToolFilters({
  categories,
  selectedCategory,
  onSelectCategory,
  layout,
  onLayoutChange,
  isSearchActive,
  query,
  onQueryChange,
}: ToolFiltersProps) {
  return (
    <div className="flex shrink-0 flex-col gap-12 px-8 pt-8 pb-12">
      <div className="flex items-center gap-8">
        <div className="min-w-0 grow">
          <SearchInput
            value={query}
            onChange={event => onQueryChange(event.target.value)}
            placeholder="Search tools"
            data-testid="devtools-search"
          />
        </div>
        <SegmentedControl
          className="shrink-0"
          selectedValue={layout}
          onSelectedChange={value => {
            if (isToolLayout(value)) onLayoutChange(value);
          }}
          tabLayout="fit"
          data-testid="devtools-layout"
        >
          <SegmentedControlButton value="list" icon={MenuBurger}>
            List
          </SegmentedControlButton>
          <SegmentedControlButton value="grid" icon={Grid}>
            Grid
          </SegmentedControlButton>
        </SegmentedControl>
      </div>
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
