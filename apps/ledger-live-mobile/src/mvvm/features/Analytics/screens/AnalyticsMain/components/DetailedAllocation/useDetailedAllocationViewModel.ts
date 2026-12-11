import { useCallback, useMemo, useState } from "react";
import { track } from "@shared/analytics";
import { useAssetDetailNavigation } from "LLM/features/AssetDetail/hooks/useAssetDetailNavigation";
import { DETAILED_ALLOCATION_PAGE } from "LLM/features/Analytics/const";
import {
  OTHER_SEGMENT_ID,
  useGroupedDonutSeries,
} from "LLM/features/Analytics/hooks/useGroupedDonutSeries";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { useNonBlacklistedDistribution } from "~/hooks/useNonBlacklistedDistribution";
import {
  counterValueCurrencySelector,
  discreetModeSelector,
  localeSelector,
} from "~/reducers/settings";
import { buildAllocationRows, buildOthersRow } from "./utils/buildAllocationRows";
import { buildDonutSegments } from "./utils/buildDonutSegments";
import type {
  AllocationCenter,
  AllocationCurrency,
  AllocationRow,
  DetailedAllocationViewModelProps,
  DetailedAllocationViewModelResult,
} from "./types";

export const useDetailedAllocationViewModel = ({
  onClose,
}: DetailedAllocationViewModelProps): DetailedAllocationViewModelResult => {
  const { t } = useTranslation();
  const distribution = useNonBlacklistedDistribution({ showEmptyAccounts: true });
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const locale = useSelector(localeSelector);
  const discreet = useSelector(discreetModeSelector);
  const { openFromAsset, hideNetwork } = useAssetDetailNavigation();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const othersLabel = t("analyticsAllocation.allocation.other");
  const assetSegments = useMemo(() => buildDonutSegments(distribution), [distribution]);
  const { segments, others } = useGroupedDonutSeries(assetSegments);

  const rows = useMemo(() => {
    const options = {
      counterValueUnit: counterValueCurrency.units[0],
      locale,
      discreet,
    };
    const assetRows = buildAllocationRows({ distribution, ...options });
    if (others.length === 0) return assetRows;

    const groupedIds = new Set(others.map(({ id }) => id));
    const grouped = distribution.filter(({ currency }) => groupedIds.has(currency.id));
    return [
      ...assetRows.filter(({ id }) => !groupedIds.has(id)),
      buildOthersRow({
        ...options,
        grouped,
        id: OTHER_SEGMENT_ID,
        name: othersLabel,
        description: t("analyticsAllocation.allocation.otherAssets", { count: grouped.length }),
      }),
    ];
  }, [distribution, others, counterValueCurrency, locale, discreet, othersLabel, t]);

  const activeId = segments.some(({ id }) => id === selectedId) ? selectedId : null;

  const handleClose = useCallback(() => {
    setSelectedId(null);
    onClose();
  }, [onClose]);

  const openAsset = useCallback(
    (currency: AllocationCurrency) => {
      track("button_clicked", { button: "View Account", page: DETAILED_ALLOCATION_PAGE });
      onClose();
      openFromAsset({ currency, source: "detailed_allocation" });
    },
    [onClose, openFromAsset],
  );

  const centers = useMemo(
    () =>
      new Map<string, AllocationCenter>(
        rows.map(({ id, name, percentLabel, currency }) => [
          id,
          {
            label: name,
            percentLabel,
            onPress: currency ? () => openAsset(currency) : undefined,
          },
        ]),
      ),
    [rows, openAsset],
  );

  const onActiveIdChange = useCallback((id: string | null) => {
    setSelectedId(id);
    if (id !== null) {
      track("button_clicked", { button: "Select Asset", page: DETAILED_ALLOCATION_PAGE });
    }
  }, []);

  const onRowPress = useCallback(
    ({ id }: AllocationRow) => onActiveIdChange(activeId === id ? null : id),
    [activeId, onActiveIdChange],
  );

  return {
    title: t("distribution.header"),
    rows,
    segments,
    assetsCount: distribution.length,
    hideNetwork,
    activeId,
    centers,
    onActiveIdChange,
    onRowPress,
    onClose: handleClose,
  };
};
