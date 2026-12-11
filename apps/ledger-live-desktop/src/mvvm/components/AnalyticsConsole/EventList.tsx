import React from "react";
import Event from "./Event";
import type { LoggableEventRenderable } from "./types";

type ListProps = {
  items: LoggableEventRenderable[];
  showExtraProps: boolean;
};

const EventList: React.FC<ListProps> = ({ items, showExtraProps }) => {
  if (items.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center px-12 py-24">
        <span className="body-3 text-muted">No events</span>
      </div>
    );
  }

  const latestTimestamp = items[items.length - 1].date.getTime();

  return (
    <div className="scrollbar-custom min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
      <div className="flex flex-col-reverse gap-6 p-8">
        {items.map(item => {
          const isLast = Math.abs(item.date.getTime() - latestTimestamp) < 1000;
          return (
            <div className="flex shrink" key={item.id}>
              <Event {...item} showExtraProps={showExtraProps} isLast={isLast} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default EventList;
