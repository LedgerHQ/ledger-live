import React from "react";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";

type StateMessageProps = Readonly<{
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}>;

export function StateMessage({
  title,
  description,
  actionLabel,
  onAction,
  testID,
}: StateMessageProps) {
  return (
    <Box
      lx={{ flex: 1, alignItems: "center", justifyContent: "center", gap: "s16", padding: "s16" }}
      testID={testID}
    >
      <Box lx={{ alignItems: "center", gap: "s8" }}>
        <Text typography="heading5SemiBold" lx={{ color: "base", textAlign: "center" }}>
          {title}
        </Text>
        {description ? (
          <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
            {description}
          </Text>
        ) : null}
      </Box>
      {actionLabel && onAction ? (
        <Button appearance="gray" size="lg" onPress={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </Box>
  );
}
