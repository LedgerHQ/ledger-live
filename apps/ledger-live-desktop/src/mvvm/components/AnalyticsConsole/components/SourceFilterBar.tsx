import React, { useCallback } from "react";
import { SegmentedControl, SegmentedControlButton } from "@ledgerhq/lumen-ui-react";
import type { SourceFilter } from "../types";

const SOURCE_FILTERS: Array<{ id: SourceFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "desktop", label: "Desktop" },
  { id: "live-apps", label: "Live Apps" },
];

const SOURCE_FILTER_SET = new Set<string>(SOURCE_FILTERS.map(filter => filter.id));

type SourceFilterBarProps = {
  value: SourceFilter;
  onChange: (filter: SourceFilter) => void;
};

export const SourceFilterBar: React.FC<SourceFilterBarProps> = ({ value, onChange }) => {
  const handleChange = useCallback(
    (next: string) => {
      if (SOURCE_FILTER_SET.has(next)) {
        onChange(next as SourceFilter);
      }
    },
    [onChange],
  );

  return (
    <div className="min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <SegmentedControl
        selectedValue={value}
        onSelectedChange={handleChange}
        tabLayout="fit"
        aria-label="Filter analytics source"
        className="w-fit"
      >
        {SOURCE_FILTERS.map(filter => (
          <SegmentedControlButton key={filter.id} value={filter.id}>
            {filter.label}
          </SegmentedControlButton>
        ))}
      </SegmentedControl>
    </div>
  );
};
