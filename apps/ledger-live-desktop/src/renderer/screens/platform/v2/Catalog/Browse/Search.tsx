import React, { useMemo, useCallback } from "react";
import {
  MediaButton,
  SearchInput,
  Select,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectList,
  SelectTrigger,
} from "@ledgerhq/lumen-ui-react";
import { Search as SearchType } from "../../hooks";
import { Categories } from "@ledgerhq/live-common/wallet-api/react/types";
import { useTranslation } from "react-i18next";

export interface Props {
  categories: Pick<Categories, "categories" | "setSelected" | "selected">;
  search: Pick<SearchType, "input" | "onChange">;
}

export function Search({ categories, search }: Props) {
  const { t } = useTranslation();

  const options = useMemo(
    () =>
      categories.categories.map((value: string) => ({
        value,
        label:
          value === "all" ? t("platform.catalog.filter.all").toUpperCase() : value.toUpperCase(),
      })),
    [categories.categories, t],
  );

  const selectedLabel = options.find(opt => opt.value === categories.selected)?.label;

  const onValueChange = useCallback(
    (selected: string | null) => {
      if (selected != null) categories.setSelected(selected);
    },
    [categories],
  );

  return (
    <div className="my-16 flex items-center gap-16">
      <div className="w-full max-w-[400px] min-w-0">
        <SearchInput
          placeholder={t("common.search")}
          value={search.input}
          onChange={e => search.onChange(e.target.value)}
        />
      </div>
      <div className="flex flex-1 items-center justify-end gap-8">
        <span className="body-3 text-muted">{t("platform.catalog.filter.categories")}</span>
        <Select
          items={options}
          value={categories.selected}
          onValueChange={onValueChange}
          disabled={!!search.input.length}
        >
          <SelectTrigger
            render={() => (
              <MediaButton appearance="no-background" size="sm" disabled={!!search.input.length}>
                {selectedLabel}
              </MediaButton>
            )}
          />
          <SelectContent className="min-w-176 bg-muted">
            <SelectList
              className="scrollbar-custom [scrollbar-gutter:auto]"
              renderItem={item => (
                <SelectItem key={item.value} value={item.value}>
                  <SelectItemText>{item.label}</SelectItemText>
                </SelectItem>
              )}
            />
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
