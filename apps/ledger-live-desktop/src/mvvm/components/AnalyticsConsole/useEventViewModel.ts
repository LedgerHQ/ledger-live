import { useCallback, useMemo, useState } from "react";
import type { LoggableEventRenderable } from "./types";

export type UseEventViewModelProps = LoggableEventRenderable & {
  showExtraProps?: boolean;
};

export function useEventViewModel({
  eventName,
  eventProperties,
  eventPropertiesWithoutExtra,
  date,
  showExtraProps = false,
}: UseEventViewModelProps) {
  const [forceShowExtra, setForceShowExtra] = useState(false);

  const propertiesToDisplay =
    showExtraProps || forceShowExtra ? eventProperties : eventPropertiesWithoutExtra;

  const propertiesText = useMemo(() => {
    if (!propertiesToDisplay) return null;

    return Object.entries(propertiesToDisplay)
      .map(([key, value]) => {
        if (Array.isArray(value)) {
          return `${key}: [${value.join(", ")}]`;
        }
        return `${key}: ${JSON.stringify(value, null, 2)}`;
      })
      .join("\n");
  }, [propertiesToDisplay]);

  const copyPayload = useMemo(
    () =>
      JSON.stringify(
        {
          eventName,
          date: date?.toISOString(),
          properties: propertiesToDisplay ?? eventProperties,
        },
        null,
        2,
      ),
    [date, eventName, eventProperties, propertiesToDisplay],
  );

  const toggleForceShowExtra = useCallback(() => {
    setForceShowExtra(prev => !prev);
  }, []);

  return {
    eventName,
    formattedTime: date?.toLocaleTimeString(),
    propertiesText,
    copyPayload,
    toggleForceShowExtra,
  };
}
