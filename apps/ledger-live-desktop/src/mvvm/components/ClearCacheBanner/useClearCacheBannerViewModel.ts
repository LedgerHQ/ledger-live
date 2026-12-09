import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { setShowClearCacheBanner } from "~/renderer/actions/settings";
import { showClearCacheBannerSelector } from "~/renderer/reducers/settings";
import { useSoftReset } from "~/renderer/reset";

export type ClearCacheBannerViewModel = Readonly<{
  isVisible: boolean;
  isLoading: boolean;
  title: string;
  description: string;
  ctaLabel: string;
  onClearCache: () => Promise<void>;
}>;

export function useClearCacheBannerViewModel(): ClearCacheBannerViewModel {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const softReset = useSoftReset();
  const showClearCacheBanner = useSelector(showClearCacheBannerSelector);
  const [isLoading, setIsLoading] = useState(false);

  const onClearCache = useCallback(async () => {
    setIsLoading(true);
    try {
      await softReset();
      dispatch(setShowClearCacheBanner(false));
    } catch {
      setIsLoading(false);
    }
  }, [dispatch, softReset]);

  return useMemo(
    () => ({
      isVisible: showClearCacheBanner || isLoading,
      isLoading,
      title: t("banners.cleanCache.title"),
      description: t("banners.cleanCache.description"),
      ctaLabel: t("banners.cleanCache.cta"),
      onClearCache,
    }),
    [showClearCacheBanner, isLoading, t, onClearCache],
  );
}
