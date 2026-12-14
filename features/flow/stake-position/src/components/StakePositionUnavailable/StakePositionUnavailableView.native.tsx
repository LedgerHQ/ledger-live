import React from "react";
import { Box, Button, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import { UNAVAILABLE_REASON } from "./stakePositionUnavailableReason";
import type { StakePositionUnavailableViewProps } from "./StakePositionUnavailableView.types";

export function StakePositionUnavailableView(props: StakePositionUnavailableViewProps) {
  if (props.reason === UNAVAILABLE_REASON.loading) {
    return (
      <Box lx={{ alignItems: "center", gap: "s16", paddingVertical: "s24" }} testID={props.testID}>
        <Spinner size={40} />
        <Text typography="body2" lx={{ color: "muted" }}>
          {props.text}
        </Text>
      </Box>
    );
  }

  return (
    <Box lx={{ gap: "s24" }} testID={props.testID}>
      <Box lx={{ gap: "s8" }}>
        <Text accessibilityRole="header" typography="heading4SemiBold" lx={{ color: "base" }}>
          {props.title}
        </Text>
        <Text typography="body2" lx={{ color: "muted" }}>
          {props.description}
        </Text>
      </Box>
      <Box lx={{ gap: "s16" }}>
        {props.retry ? (
          <Button appearance="base" size="lg" isFull onPress={props.retry.onRetry}>
            {props.retry.label}
          </Button>
        ) : null}
        <Button appearance="gray" size="lg" isFull onPress={props.onDismiss}>
          {props.closeLabel}
        </Button>
      </Box>
    </Box>
  );
}
