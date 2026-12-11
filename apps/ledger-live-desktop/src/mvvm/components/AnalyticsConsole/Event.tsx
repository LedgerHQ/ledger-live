import React from "react";
import { Clipboard, IconButton, Tag } from "@ledgerhq/lumen-ui-react";
import { cn } from "LLD/utils/cn";
import type { LoggableEventRenderable } from "./types";
import { useEventViewModel } from "./useEventViewModel";

type Props = LoggableEventRenderable & {
  showExtraProps?: boolean;
  isLast?: boolean;
};

type EventViewProps = {
  eventName: string;
  source?: string;
  formattedTime?: string;
  propertiesText: string | null;
  copyPayload: string;
  isLast?: boolean;
  onToggleExtra: () => void;
};

const EventView: React.FC<EventViewProps> = ({
  eventName,
  source,
  formattedTime,
  propertiesText,
  copyPayload,
  isLast,
  onToggleExtra,
}) => (
  <div
    onClick={onToggleExtra}
    className={cn(
      "group flex w-full shrink cursor-pointer flex-col items-start gap-4 rounded-md border-s-2 px-10 py-8 transition-colors hover:bg-surface-hover",
      isLast ? "border-active bg-surface" : "border-transparent bg-muted-transparent",
    )}
  >
    <div className="flex w-full items-center justify-between gap-8">
      <span className="body-3-semi-bold min-w-0 truncate text-base">{eventName}</span>
      <div className="flex shrink-0 items-center gap-4">
        <span className="body-4 text-muted">{formattedTime}</span>
        <Clipboard
          value={copyPayload}
          resetDelay={1500}
          render={({ handleCopy, Icon, isCopied, statusLabel }) => (
            <IconButton
              appearance="no-background"
              size="xs"
              icon={Icon}
              aria-label={statusLabel}
              onClick={e => {
                e.stopPropagation();
                void handleCopy();
              }}
              className={cn(
                "transition-opacity",
                isCopied ? "text-success opacity-100" : "opacity-0 group-hover:opacity-100",
              )}
            />
          )}
        />
      </div>
    </div>
    {source ? <Tag size="sm" appearance="accent" label={source} /> : null}
    {propertiesText ? (
      <span className="body-4 break-all whitespace-pre-wrap text-muted">{propertiesText}</span>
    ) : null}
  </div>
);

const Event: React.FC<Props> = ({ isLast, source, ...viewModelProps }) => {
  const { eventName, formattedTime, propertiesText, copyPayload, toggleForceShowExtra } =
    useEventViewModel(viewModelProps);

  return (
    <EventView
      eventName={eventName}
      source={source}
      formattedTime={formattedTime}
      propertiesText={propertiesText}
      copyPayload={copyPayload}
      isLast={isLast}
      onToggleExtra={toggleForceShowExtra}
    />
  );
};

export default React.memo(Event);
