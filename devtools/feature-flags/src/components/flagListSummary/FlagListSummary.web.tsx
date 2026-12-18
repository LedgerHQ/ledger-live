import { Button, Tag } from "@ledgerhq/lumen-ui-react";

export interface FlagListSummaryProps {
  readonly overrideCount: number;
  readonly numberOfFlags: number;
  readonly numberOfFilteredFlags: number;
  readonly hasActiveFilters: boolean;
  readonly isOverriddenFilterActive: boolean;
  readonly onToggleOverriddenFilter: () => void;
  readonly onClearFilters: () => void;
  readonly onResetAll: () => void;
}

export function FlagListSummary({
  overrideCount,
  numberOfFlags,
  numberOfFilteredFlags,
  hasActiveFilters,
  isOverriddenFilterActive,
  onToggleOverriddenFilter,
  onClearFilters,
  onResetAll,
}: FlagListSummaryProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-8 bg-canvas-muted px-16 py-6">
      <div className="flex items-center gap-8">
        <p className="body-3 text-muted tabular-nums">
          <span className="body-3-semi-bold text-base">{numberOfFilteredFlags}</span> of{" "}
          {numberOfFlags} flags
        </p>
        {overrideCount > 0 && (
          <>
            <span className="text-muted" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={onToggleOverriddenFilter}
              aria-pressed={isOverriddenFilterActive}
              className="cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-focus"
            >
              <Tag
                appearance={isOverriddenFilterActive ? "accent" : "accent-subtle"}
                size="sm"
                label={`${overrideCount} overridden`}
              />
            </button>
          </>
        )}
      </div>
      {(hasActiveFilters || overrideCount > 0) && (
        <div className="flex items-center gap-4">
          {hasActiveFilters && (
            <Button appearance="no-background" size="sm" onClick={onClearFilters}>
              Clear filters
            </Button>
          )}
          {overrideCount > 0 && (
            <Button appearance="no-background" size="sm" onClick={onResetAll}>
              Reset all
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
