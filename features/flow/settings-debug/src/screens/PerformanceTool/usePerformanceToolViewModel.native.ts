import { usePerformanceToolLabels } from "../../copy/usePerformanceToolLabels";
import type { PerformanceToolProps } from "./PerformanceTool.types";

export function usePerformanceToolViewModel({ startupTime, origin, events }: PerformanceToolProps) {
  const labels = usePerformanceToolLabels(origin);
  return {
    title: labels.title,
    description: labels.description,
    duration: labels.duration(startupTime),
    events: events.map(({ event, time, count }) => ({
      event,
      label: labels.eventLabel(event, count),
      duration: labels.duration(time),
    })),
  };
}
