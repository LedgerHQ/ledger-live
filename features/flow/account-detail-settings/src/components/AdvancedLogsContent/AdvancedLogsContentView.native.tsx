import React from "react";
import { ScrollView } from "react-native";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { Check } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { AdvancedLogsContentViewProps } from "./types";

export function AdvancedLogsContentView({
  json,
  copyLabel,
  isCopied,
  onCopy,
}: AdvancedLogsContentViewProps) {
  return (
    <Box lx={{ flex: 1 }} testID="account-settings-advanced-logs-content">
      <ScrollView style={{ flex: 1 }} alwaysBounceVertical={false}>
        <Box lx={{ paddingBottom: "s24" }}>
          <Text
            typography="body1"
            lx={{ color: "muted" }}
            testID="account-settings-advanced-logs-json"
          >
            {json}
          </Text>
        </Box>
      </ScrollView>
      <Button
        appearance="base"
        size="lg"
        isFull
        icon={isCopied ? Check : undefined}
        onPress={onCopy}
        testID="account-settings-copy-logs"
      >
        {copyLabel}
      </Button>
    </Box>
  );
}
