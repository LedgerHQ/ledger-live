import React from "react";
import { View } from "react-native";
import { SvgUri } from "react-native-svg";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import type { ProviderMarkViewProps } from "./ProviderMark.types";

const MARK_SIZE = 24;
const MARK_RADIUS = 6;

export function ProviderMarkView({ label, iconUrl, onIconError }: ProviderMarkViewProps) {
  if (iconUrl) {
    return (
      <View
        style={{
          width: MARK_SIZE,
          height: MARK_SIZE,
          borderRadius: MARK_RADIUS,
          overflow: "hidden",
        }}
        testID="agent-intent-provider-icon"
      >
        <SvgUri uri={iconUrl} width={MARK_SIZE} height={MARK_SIZE} onError={onIconError} />
      </View>
    );
  }

  return (
    <Box
      lx={{
        width: "s24",
        height: "s24",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "sm",
        backgroundColor: "mutedStrong",
      }}
      testID="agent-intent-provider-letter"
    >
      <Text typography="body3SemiBold" lx={{ color: "white" }}>
        {label.charAt(0).toUpperCase()}
      </Text>
    </Box>
  );
}
