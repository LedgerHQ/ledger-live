import React from "react";
import { Card, Clipboard, IconButton, Tag } from "@ledgerhq/lumen-ui-react";
import type { LoggableEventRenderable } from "../AnalyticsConsoleView.types";
import { useEventViewModel } from "../useEventViewModel";

type Props = LoggableEventRenderable & {
  showExtraProps?: boolean;
  isLast?: boolean;
};

type EventViewProps = Readonly<{
  eventName: string;
  source?: string;
  formattedTime?: string;
  propertiesText: string | null;
  copyPayload: string;
  isLast?: boolean;
  onToggleExtra: () => void;
}>;

function EventView({
  eventName,
  source,
  formattedTime,
  propertiesText,
  copyPayload,
  isLast,
  onToggleExtra,
}: EventViewProps) {
  const borderClass = isLast ? "border-active" : "border-transparent";

  return (
    <Card
      type="interactive"
      onClick={onToggleExtra}
      className={`group w-full items-start gap-4 border-s-2 px-10 py-8 ${borderClass}`}
    >
      <div className="flex w-full items-center gap-4">
        <span className="body-3-semi-bold min-w-0 flex-1 truncate text-base">{eventName}</span>
        <span className="body-4 shrink-0 text-muted">{formattedTime}</span>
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
              className={`shrink-0 transition-opacity ${
                isCopied ? "text-success opacity-100" : "opacity-0 group-hover:opacity-100"
              }`}
            />
          )}
        />
      </div>
      {source ? <Tag size="sm" appearance="accent" label={source} /> : null}
      {propertiesText ? (
        <span className="body-4 break-all whitespace-pre-wrap text-muted">{propertiesText}</span>
      ) : null}
    </Card>
  );
}

function EventComponent({ isLast, source, ...viewModelProps }: Props) {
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
}

export const Event = React.memo(EventComponent);
