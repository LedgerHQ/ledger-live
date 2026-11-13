import React, { useCallback, memo } from "react";
import { Trans } from "react-i18next";
import IconAngleDown from "~/renderer/icons/AngleDown";
import IconAngleUp from "~/renderer/icons/AngleUp";
import DropDownSelector, { DropDownItem } from "~/renderer/components/DropDownSelector";
import Box from "~/renderer/components/Box";
import BoldToggle from "~/renderer/components/BoldToggle";
import Text from "~/renderer/components/Text";
import { AppType } from "@ledgerhq/live-common/apps/filtering";

type FilterItem<K extends string> = {
  key: K;
  label: React.JSX.Element;
};

type FilterDropdownProps<K extends string> = {
  title: React.JSX.Element;
  items: Array<FilterItem<K>>;
  value: K;
  onChange: (key: K) => void;
  testIdPrefix: string;
};

/** "Title: Value ▾" dropdown shared by the filters of the app list header. */
export const FilterDropdown = <K extends string>({
  title,
  items,
  value,
  onChange,
  testIdPrefix,
}: FilterDropdownProps<K>) => {
  const onChangeWrapper = useCallback(
    (item: FilterItem<K> | null | undefined) => {
      if (!item) return;
      onChange(item.key);
    },
    [onChange],
  );

  const renderItem = useCallback(
    ({ item, isActive }: { item: FilterItem<K>; isActive: boolean }) => (
      <DropDownItem
        alignItems="center"
        justifyContent="flex-start"
        horizontal
        isActive={isActive}
        flow={2}
        data-testid={`${testIdPrefix}-option-${item.key}`}
      >
        <Box grow alignItems="flex-start">
          <BoldToggle isBold={isActive}>{item.label}</BoldToggle>
        </Box>
      </DropDownItem>
    ),
    [testIdPrefix],
  );

  return (
    <DropDownSelector
      items={items}
      renderItem={renderItem}
      onChange={onChangeWrapper}
      value={items.find(item => item.key === value)}
      controlled
    >
      {({ isOpen, value: selected }) =>
        selected ? (
          <Box horizontal flow={1} data-testid={`${testIdPrefix}-button`}>
            <Text color="neutral.c70" ff="Inter|SemiBold" fontSize={4}>
              {title}
            </Text>
            <Box
              alignItems="center"
              className="text-interactive"
              ff="Inter|SemiBold"
              flow={1}
              fontSize={4}
              horizontal
            >
              <Text className="text-interactive">{selected.label}</Text>
              {isOpen ? <IconAngleUp size={16} /> : <IconAngleDown size={16} />}
            </Box>
          </Box>
        ) : null
      }
    </DropDownSelector>
  );
};

type Props = {
  onFilterChange: (key: AppType) => void;
  filter: AppType;
};

const filterItems: Array<FilterItem<AppType>> = [
  {
    key: "all",
    label: <Trans i18nKey="manager.applist.filter.all" />,
  },
  {
    key: "not_installed",
    label: <Trans i18nKey="manager.applist.filter.not_installed" />,
  },
  {
    key: "supported",
    label: <Trans i18nKey="manager.applist.filter.supported" />,
  },
];

const Filter = ({ onFilterChange, filter }: Props) => (
  <FilterDropdown
    title={<Trans i18nKey="manager.applist.filter.title" />}
    items={filterItems}
    value={filter}
    onChange={onFilterChange}
    testIdPrefix="manager-filter"
  />
);

export default memo<Props>(Filter);
