import { useCallback, useEffect, useRef, useState } from "react";
import { map } from "rxjs/operators";
import { analyticsEvents$ } from "@shared/analytics";
import type { WalletAppAnalyticsEvent } from "./AnalyticsConsole.types";
import type { LoggableEventRenderable } from "./AnalyticsConsoleView.types";

type UseAnalyticsEventsLogParams = Readonly<{
  limit?: number;
  subscribeWalletAppEvents?: (listener: (event: WalletAppAnalyticsEvent) => void) => () => void;
}>;

export function useAnalyticsEventsLog({
  limit = 200,
  subscribeWalletAppEvents,
}: UseAnalyticsEventsLogParams = {}) {
  const id = useRef(0);
  const [items, setItems] = useState<LoggableEventRenderable[]>([]);

  const addItem = useCallback(
    (item: LoggableEventRenderable) => {
      setItems(currentItems => {
        if (limit <= 0) return [];
        if (limit === 1) return [item];
        return [...currentItems.slice(-(limit - 1)), item];
      });
    },
    [limit],
  );

  useEffect(() => {
    const subscription = analyticsEvents$
      .pipe(map(item => ({ ...item, id: ++id.current })))
      .subscribe(addItem);

    const unsubscribeWalletApp = subscribeWalletAppEvents?.(event => {
      addItem({
        id: ++id.current,
        eventName: event.eventName,
        eventProperties: event.eventProperties,
        eventPropertiesWithoutExtra: undefined,
        date: new Date(event.timestamp),
        source: event.manifestId,
      });
    });

    return () => {
      subscription.unsubscribe();
      unsubscribeWalletApp?.();
    };
  }, [addItem, subscribeWalletAppEvents]);

  const clearItems = useCallback(() => {
    setItems([]);
  }, []);

  return {
    items,
    clearItems,
  };
}
