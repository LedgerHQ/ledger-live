import { SearchInput, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import { Grid, MenuBurger } from "@ledgerhq/lumen-ui-react/symbols";
import { TAB_ICONS } from "../../categoryConfig";
import { isToolLayout, type ToolLayout } from "../../hooks/useSessionToolLayout";
import type { ToolTab } from "../../utils/toolTabs";

type ToolFiltersProps = Readonly<{
  tabs: readonly ToolTab[];
  toolCount: number;
  selectedTab: ToolTab | null;
  onSelectTab: (tab: ToolTab) => void;
  layout: ToolLayout;
  onLayoutChange: (layout: ToolLayout) => void;
  isSearchActive: boolean;
  query: string;
  onQueryChange: (query: string) => void;
}>;

export function ToolFilters({
  tabs,
  toolCount,
  selectedTab,
  onSelectTab,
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
            placeholder={`Search ${toolCount} tools`}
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
      {!isSearchActive && selectedTab && (
        <SegmentedControl
          data-testid="devtools-categories"
          selectedValue={selectedTab}
          onSelectedChange={onSelectTab}
          tabLayout="fit"
        >
          {tabs.map(tab => (
            <SegmentedControlButton key={tab} value={tab} icon={TAB_ICONS[tab]}>
              {tab}
            </SegmentedControlButton>
          ))}
        </SegmentedControl>
      )}
    </div>
  );
}
