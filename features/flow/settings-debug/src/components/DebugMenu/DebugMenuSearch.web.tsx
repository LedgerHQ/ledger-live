import React from "react";
import { SearchInput, SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import { Grid, MenuBurger } from "@ledgerhq/lumen-ui-react/symbols";
import { isDebugMenuLayout } from "../../model/debugVocabulary";
import { DEBUG_TEST_IDS } from "./debugTestIds";
import type { DebugMenuSearchViewProps, DebugMenuLayoutViewProps } from "./DebugMenuView.types";

type Props = Readonly<{
  search: DebugMenuSearchViewProps;
  layout?: DebugMenuLayoutViewProps;
}>;

export function DebugMenuSearch({ search, layout }: Props) {
  return (
    <div className="flex flex-col px-8">
      <div className="flex items-center gap-8 pt-8 pb-12">
        <div className="min-w-0 grow">
          <SearchInput
            placeholder={search.placeholder}
            value={search.value}
            onChange={event => search.onChange(event.target.value)}
            data-testid={DEBUG_TEST_IDS.search}
          />
        </div>
        {layout && (
          <SegmentedControl
            className="shrink-0"
            selectedValue={layout.value}
            onSelectedChange={value => {
              if (isDebugMenuLayout(value)) layout.onChange(value);
            }}
            tabLayout="fit"
            data-testid={DEBUG_TEST_IDS.layout}
          >
            <SegmentedControlButton
              value="list"
              icon={MenuBurger}
              data-testid={DEBUG_TEST_IDS.layoutList}
            >
              {layout.listLabel}
            </SegmentedControlButton>
            <SegmentedControlButton
              value="grid"
              icon={Grid}
              data-testid={DEBUG_TEST_IDS.layoutGrid}
            >
              {layout.gridLabel}
            </SegmentedControlButton>
          </SegmentedControl>
        )}
      </div>
      {search.emptyLabel && (
        <span className="body-2 text-muted" data-testid={DEBUG_TEST_IDS.searchEmpty}>
          {search.emptyLabel}
        </span>
      )}
    </div>
  );
}
