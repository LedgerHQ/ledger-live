import { useCallback, useState } from "react";
import { track } from "@shared/analytics";
import { useTranslation } from "~/context/Locale";
import { ANALYTICS_PAGE } from "LLM/features/Analytics/const";
import type { AssetAllocationBannerViewModelResult } from "./types";

export function useAssetAllocationBannerViewModel(): AssetAllocationBannerViewModelResult {
  const { t } = useTranslation();
  const [isAllocationOpen, setIsAllocationOpen] = useState(false);

  const openAllocation = useCallback(() => {
    track("button_clicked", { button: "Detailed Allocation", page: ANALYTICS_PAGE });
    setIsAllocationOpen(true);
  }, []);

  const closeAllocation = useCallback(() => setIsAllocationOpen(false), []);

  return {
    title: t("analyticsAllocation.allocation.title"),
    isAllocationOpen,
    openAllocation,
    closeAllocation,
  };
}
