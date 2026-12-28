import React, { useCallback, useMemo } from "react";
import {
  MediaButton,
  Select,
  SelectContent,
  SelectEmptyState,
  SelectItem,
  SelectItemText,
  SelectList,
  SelectSearch,
  SelectTrigger,
} from "@ledgerhq/lumen-ui-react";
import { matchesSettingsOption } from "../../../../logic/settingsOptionSearch";
import { getSelectedOption, getSelectedOptionLabel } from "../../../../logic/settingsRowTrailing";
import type { SettingsRowSelectProps } from "./SettingsRowSelect.types";

export function SettingsRowSelect({ trailing, rowTitle, disabled }: SettingsRowSelectProps) {
  const { value, options, onSelectOption, search, placeholder } = trailing;
  const onValueChange = useCallback(
    (selected: string | null) => {
      if (selected !== null) onSelectOption(selected);
    },
    [onSelectOption],
  );
  const selectedLabel = getSelectedOptionLabel(options, value, placeholder);
  const selectedLeading = getSelectedOption(options, value)?.leading;
  const leadingByValue = useMemo(
    () => new Map(options.map(option => [option.value, option.leading])),
    [options],
  );

  return (
    <Select
      items={[...options]}
      value={value}
      onValueChange={onValueChange}
      filter={matchesSettingsOption}
      disabled={disabled}
    >
      <SelectTrigger
        render={() => (
          <MediaButton
            appearance="gray"
            size="sm"
            disabled={disabled}
            aria-label={rowTitle}
            leadingContent={selectedLeading}
          >
            {selectedLabel}
          </MediaButton>
        )}
      />
      <SelectContent
        align="end"
        className="max-h-[min(var(--available-height,320px),320px)] w-max min-w-[256px] max-w-(--available-width) bg-muted"
      >
        {search && <SelectSearch placeholder={search.placeholder} />}
        {search && <SelectEmptyState title={search.emptyLabel} />}
        <SelectList
          className="scrollbar-custom"
          renderItem={item => (
            <SelectItem key={item.value} value={item.value}>
              {leadingByValue.get(item.value)}
              <SelectItemText>{item.label}</SelectItemText>
              {item.description && (
                <span className="ms-auto body-3 text-muted group-data-selected/item:hidden">
                  {item.description}
                </span>
              )}
            </SelectItem>
          )}
        />
      </SelectContent>
    </Select>
  );
}
