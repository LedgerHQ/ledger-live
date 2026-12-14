import React from "react";
import useAnalyticsEventsLog from "./useAnalyticsEventsLog";
import Event from "./Event";

type ListProps = {
  showExtraProps: boolean;
  hideSyncEvents: boolean;
};

const EventList: React.FC<ListProps> = ({ showExtraProps, hideSyncEvents }) => {
  const { items } = useAnalyticsEventsLog();
  return (
    <div className="flex w-320 flex-col-reverse gap-6 p-8">
      {items
        .filter(event => !(hideSyncEvents && event.eventName.startsWith("Sync")))
        .map((item, _, filteredItems) => {
          const isLast =
            Math.abs(item.date.getTime() - filteredItems[filteredItems.length - 1].date.getTime()) <
            1000;
          return (
            <div className="flex shrink" key={item.id}>
              <Event {...item} showExtraProps={showExtraProps} isLast={isLast} />
            </div>
          );
        })}
    </div>
  );
};

export default EventList;
