import React, { memo } from "react";
import { Trans } from "react-i18next";
import type { AppDeveloperFilter } from "@ledgerhq/live-common/apps/developer";
import { FilterDropdown } from "./Filter";

type Props = {
  onDeveloperChange: (key: AppDeveloperFilter) => void;
  developer: AppDeveloperFilter;
};

const developerItems: Array<{ key: AppDeveloperFilter; label: React.JSX.Element }> = [
  { key: "all", label: <Trans i18nKey="manager.applist.developerFilter.all" /> },
  { key: "ledger", label: <Trans i18nKey="manager.applist.developerFilter.ledger" /> },
  { key: "community", label: <Trans i18nKey="manager.applist.developerFilter.community" /> },
];

/** Developer filter of the app list: All, Ledger apps or community apps. */
const DeveloperFilter = ({ onDeveloperChange, developer }: Props) => (
  <FilterDropdown
    title={<Trans i18nKey="manager.applist.developerFilter.title" />}
    items={developerItems}
    value={developer}
    onChange={onDeveloperChange}
    testIdPrefix="manager-developer-filter"
  />
);

export default memo<Props>(DeveloperFilter);
