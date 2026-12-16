import React from "react";
import type { DeliveryStatus } from "@shared/analytics";
import { Box, Card, Clipboard, IconButton, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import type { LoggableEventRenderable } from "../AnalyticsConsoleView.types";
import { useEventViewModel } from "../useEventViewModel";

type Props = LoggableEventRenderable & {
  showExtraProps?: boolean;
  isLast?: boolean;
};

const DELIVERY_STATUS_TEXT_COLOR: Record<DeliveryStatus, "base" | "interactive" | "error"> = {
  enqueued: "base",
  flushed: "interactive",
  skipped_no_token: "error",
  skipped_no_client: "error",
  skipped_no_store: "error",
  failed_tracking: "error",
  failed_enrichment: "error",
  failed_filter: "error",
  failed_identify: "error",
};

const DELIVERY_STATUS_TAG_APPEARANCE: Record<
  Exclude<DeliveryStatus, "enqueued">,
  "accent" | "error"
> = {
  flushed: "accent",
  skipped_no_token: "error",
  skipped_no_client: "error",
  skipped_no_store: "error",
  failed_tracking: "error",
  failed_enrichment: "error",
  failed_filter: "error",
  failed_identify: "error",
};

function EventComponent({ isLast, source, deliveryStatus, ...viewModelProps }: Props) {
  const { eventName, formattedTime, propertiesText, copyPayload, toggleForceShowExtra } =
    useEventViewModel(viewModelProps);

  const eventNameColor = deliveryStatus ? DELIVERY_STATUS_TEXT_COLOR[deliveryStatus] : "base";
  const showDeliveryTag = deliveryStatus !== undefined && deliveryStatus !== "enqueued";

  return (
    <Card type="interactive" onPress={toggleForceShowExtra}>
      <Box
        lx={{
          width: "full",
          paddingHorizontal: "s12",
          paddingVertical: "s12",
          gap: "s8",
          borderStartWidth: "s2",
          borderStartColor: isLast ? "active" : "mutedSubtle",
        }}
      >
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8", width: "full" }}>
          <Text
            typography="body2SemiBold"
            numberOfLines={1}
            lx={{ flex: 1, color: eventNameColor }}
          >
            {eventName}
          </Text>
          <Text typography="body3" lx={{ color: "muted" }}>
            {formattedTime}
          </Text>
          <Clipboard
            value={copyPayload}
            resetDelay={1500}
            render={({ handleCopy, Icon, statusLabel }) => (
              <IconButton
                appearance="no-background"
                size="xs"
                icon={Icon}
                accessibilityLabel={statusLabel}
                onPress={() => void handleCopy()}
              />
            )}
          />
        </Box>

        {source || showDeliveryTag ? (
          <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s6", flexWrap: "wrap" }}>
            {source ? <Tag size="sm" appearance="accent" label={source} /> : null}
            {showDeliveryTag ? (
              <Tag
                size="sm"
                appearance={DELIVERY_STATUS_TAG_APPEARANCE[deliveryStatus]}
                label={deliveryStatus}
              />
            ) : null}
          </Box>
        ) : null}

        {propertiesText ? (
          <Text typography="body3" lx={{ width: "full", color: "muted" }}>
            {propertiesText}
          </Text>
        ) : null}
      </Box>
    </Card>
  );
}

export const Event = React.memo(EventComponent);
