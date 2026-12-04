import React, { memo } from "react";
import { useTranslation } from "react-i18next";
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@ledgerhq/lumen-ui-react";
import { ChevronDown } from "@ledgerhq/lumen-ui-react/symbols";
import type { AppDeveloperFilter } from "@ledgerhq/live-common/apps/developer";

type Props = {
  onDeveloperChange: (key: AppDeveloperFilter) => void;
  developer: AppDeveloperFilter;
};

const DEVELOPER_FILTERS: AppDeveloperFilter[] = ["all", "ledger", "community"];

const isDeveloperFilter = (value: unknown): value is AppDeveloperFilter =>
  DEVELOPER_FILTERS.some(filter => filter === value);

/** Developer filter of the app catalog: All, Ledger apps or community apps. */
const DeveloperFilter = ({ onDeveloperChange, developer }: Props) => {
  const { t } = useTranslation();
  const labelOf = (filter: AppDeveloperFilter) => t(`manager.applist.developerFilter.${filter}`);

  return (
    <Menu>
      <MenuTrigger
        render={
          <button
            type="button"
            className="flex cursor-pointer items-center gap-4"
            data-testid="manager-developer-filter-button"
          >
            <span className="body-2-semi-bold text-muted">
              {t("manager.applist.developerFilter.title")}
            </span>
            <span className="body-2-semi-bold text-interactive">{labelOf(developer)}</span>
            <ChevronDown size={16} className="text-interactive" />
          </button>
        }
      />
      <MenuContent className="pointer-events-auto w-208" align="start">
        <MenuRadioGroup
          value={developer}
          onValueChange={value => {
            if (isDeveloperFilter(value)) onDeveloperChange(value);
          }}
        >
          {DEVELOPER_FILTERS.map(filter => (
            <MenuRadioItem
              key={filter}
              value={filter}
              closeOnClick
              className="cursor-pointer"
              data-testid={`manager-developer-filter-option-${filter}`}
            >
              {labelOf(filter)}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
};

export default memo<Props>(DeveloperFilter);
