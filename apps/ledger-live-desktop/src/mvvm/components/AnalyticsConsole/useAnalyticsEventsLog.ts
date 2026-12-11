import { useState, useCallback, useEffect, useRef } from "react";
import { map } from "rxjs/operators";
import { analyticsEvents$ } from "@shared/analytics";
import { webview } from "~/renderer/bridge";
import type { LoggableEventRenderable } from "./types";

export default function useAnalyticsEventsLog(limit = 200) {
  const id = useRef(0);
  const [items, setItems] = useState<LoggableEventRenderable[]>([]);
  const addItem = useCallback(
    (item: LoggableEventRenderable) => {
      setItems(currentItems => [...currentItems.slice(-(limit - 1)), item]);
    },
    [limit],
  );
  useEffect(() => {
    const subscription = analyticsEvents$
      .pipe(map(item => ({ ...item, id: ++id.current })))
      .subscribe(addItem);

    const unsubscribeWebview = webview.onAnalyticsEvent(event => {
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
      unsubscribeWebview();
    };
  }, [addItem]);

  const clearItems = useCallback(() => {
    setItems([]);
  }, []);

  return {
    items,
    clearItems,
  };
}
