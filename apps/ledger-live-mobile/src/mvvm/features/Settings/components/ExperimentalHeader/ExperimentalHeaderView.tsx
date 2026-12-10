import React from "react";
import Animated from "react-native-reanimated";
import { Trans } from "~/context/Locale";
import { Box, Pressable, Text } from "@ledgerhq/lumen-ui-rnative";
import { ChevronRight, Tools, Warning } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { ExperimentalHeaderViewProps } from "./types";

const rowLx = {
  flexDirection: "row",
  alignItems: "center",
  gap: "s8",
  paddingHorizontal: "s12",
  height: "full",
  flexShrink: 1,
} as const;

export function ExperimentalHeaderView({
  isMock,
  isExperimental,
  areFeatureFlagsOverridden,
  isVisible,
  top,
  rowHeight,
  containerHeight,
  opacityStyle,
  heightStyle,
  onPressMock,
  onPressExperimental,
  onPressFlags,
}: ExperimentalHeaderViewProps) {
  const content = isMock ? (
    <Pressable
      testID="experimental-header-mock"
      accessibilityRole="button"
      onPress={onPressMock}
      lx={rowLx}
    >
      <Text typography="body2SemiBold" numberOfLines={1} lx={{ color: "active", flexShrink: 1 }}>
        {"MOCK"}
      </Text>
    </Pressable>
  ) : (
    <>
      {isExperimental && (
        <Pressable
          testID="experimental-header-experimental"
          accessibilityRole="button"
          onPress={onPressExperimental}
          lx={rowLx}
        >
          <Tools size={16} color="active" />
          <Text
            typography="body2SemiBold"
            numberOfLines={1}
            lx={{ color: "active", flexShrink: 1 }}
          >
            <Trans i18nKey="settings.display.developerMode" />
          </Text>
        </Pressable>
      )}
      {areFeatureFlagsOverridden && (
        <Pressable
          testID="experimental-header-flags"
          accessibilityRole="button"
          onPress={onPressFlags}
          lx={rowLx}
        >
          <Warning size={16} color="active" />
          <Text
            typography="body2SemiBold"
            numberOfLines={1}
            lx={{ color: "active", flexShrink: 1 }}
          >
            <Trans i18nKey="settings.debug.bannerTitle" />
          </Text>
          <ChevronRight size={16} color="active" />
        </Pressable>
      )}
    </>
  );

  const row = (
    <Box
      lx={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
      }}
      style={{ position: "absolute", left: 0, right: 0, top, height: rowHeight }}
    >
      {content}
    </Box>
  );

  if (isMock) {
    return (
      <Box lx={{ backgroundColor: "activeSubtle" }} style={{ height: containerHeight }}>
        {row}
      </Box>
    );
  }

  return (
    <Animated.View
      testID="experimental-header-container"
      pointerEvents={isVisible ? "auto" : "none"}
      accessibilityElementsHidden={!isVisible}
      importantForAccessibility={isVisible ? "auto" : "no-hide-descendants"}
      style={[heightStyle, { overflow: "hidden" }]}
    >
      <Box lx={{ flex: 1, backgroundColor: "activeSubtle" }}>
        <Animated.View style={[{ flex: 1 }, opacityStyle]}>{row}</Animated.View>
      </Box>
    </Animated.View>
  );
}
