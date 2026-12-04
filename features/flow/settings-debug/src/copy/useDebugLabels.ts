import { useCallback, useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { DebugEntryId, DebugSectionId } from "../model/debugCatalog";

export type DebugLabels = Readonly<{
  sectionTitle: (section: DebugSectionId) => string;
  entryTitle: (entry: DebugEntryId) => string;
  back: string;
  layout: Readonly<{ grid: string; list: string }>;
  destructive: string;
  search: Readonly<{ placeholder: string; empty: string; category: string }>;
}>;

export function useDebugLabels(): DebugLabels {
  const { t } = useTranslation();
  const sectionTitle = useCallback(
    (section: DebugSectionId) => t(`settings.debug.sections.${section}`),
    [t],
  );
  const entryTitle = useCallback(
    (entry: DebugEntryId) => t(`settings.debug.entries.${entry}`),
    [t],
  );
  return useMemo(
    () => ({
      sectionTitle,
      entryTitle,
      back: t("settings.debug.back"),
      layout: {
        grid: t("settings.debug.layout.grid"),
        list: t("settings.debug.layout.list"),
      },
      destructive: t("settings.debug.tags.destructive"),
      search: {
        placeholder: t("settings.debug.search.placeholder"),
        empty: t("settings.debug.search.empty"),
        category: t("settings.debug.search.category"),
      },
    }),
    [t, sectionTitle, entryTitle],
  );
}
