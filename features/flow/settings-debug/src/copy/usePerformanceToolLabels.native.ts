import { useTranslation } from "@shared/i18n";
import type { PerformanceToolProps } from "../screens/PerformanceTool/PerformanceTool.types";

const descriptionKeys = {
  process: "settings.debug.startupTiming.process",
  js: "settings.debug.startupTiming.js",
  development: "settings.debug.startupTiming.development",
} as const satisfies Record<PerformanceToolProps["origin"], string>;

export function usePerformanceToolLabels(origin: PerformanceToolProps["origin"]) {
  const { t } = useTranslation();
  return {
    title: t("settings.debug.startupTiming.title"),
    description: t(descriptionKeys[origin]),
    duration: (time: number) => t("settings.debug.startupTiming.duration", { time }),
    eventLabel: (event: string, count: number) =>
      t("settings.debug.startupTiming.event", { event, count }),
  };
}
