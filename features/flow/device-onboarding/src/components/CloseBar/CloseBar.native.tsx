import React from "react";
import { StyleSheet, View } from "react-native";
import { IconButton } from "@ledgerhq/lumen-ui-rnative";
import { Close } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { DeviceOnboardingCloseBarProps } from "./types";

const HEADER_CONTENT_HEIGHT = 44;
const HEADER_OFFSET_TOP = 8;

export function DeviceOnboardingCloseBar({
  label,
  testID,
  onPress,
  hasExperimentalHeader = false,
}: DeviceOnboardingCloseBarProps) {
  const { top } = useSafeAreaInsets();
  const paddingTop = (hasExperimentalHeader ? 0 : top) + HEADER_OFFSET_TOP;

  return (
    <View style={{ paddingTop }}>
      <View style={styles.bar}>
        {onPress ? (
          <IconButton
            appearance="no-background"
            size="md"
            icon={Close}
            accessibilityLabel={label}
            testID={testID}
            onPress={onPress}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: HEADER_CONTENT_HEIGHT,
    alignItems: "flex-end",
    justifyContent: "center",
    paddingRight: 16,
  },
});
