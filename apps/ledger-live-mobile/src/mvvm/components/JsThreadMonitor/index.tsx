import React from "react";
import { StyleSheet } from "react-native";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { FloatingButton } from "@shared/ui-floating-button";
import useEnv from "@features/platform-env";
import { useJsThreadMonitor } from "./useJsThreadMonitor";

export function JsThreadMonitor() {
  if (!useEnv("JS_THREAD_MONITOR")) return null;
  return (
    <FloatingButton width={44} height={36}>
      <BadgeContent />
    </FloatingButton>
  );
}

const PLACEHOLDER = "-";

type SeverityColor = "muted" | "success" | "warning" | "error";

function BadgeContent() {
  const { stallPercentage, maxStall } = useJsThreadMonitor();

  const color = getSeverityColor(stallPercentage);
  const percentageText = stallPercentage === null ? PLACEHOLDER : `${stallPercentage.toFixed(1)}%`;
  const maxStallText = maxStall === null ? PLACEHOLDER : `${maxStall}ms`;

  return (
    <Box
      lx={{
        minWidth: "s44",
        minHeight: "s36",
        borderRadius: "md",
        backgroundColor: "surface",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: "s4",
        paddingVertical: "s2",
      }}
    >
      <Text typography="body4SemiBold" lx={{ color }} style={styles.tabular}>
        {percentageText}
      </Text>
      <Text typography="body4" lx={{ color: "muted" }} style={styles.tabular}>
        {maxStallText}
      </Text>
    </Box>
  );
}

function getSeverityColor(stallPercentage: number | null): SeverityColor {
  if (stallPercentage === null) return "muted";
  if (stallPercentage < 5) return "success";
  if (stallPercentage < 15) return "warning";
  return "error";
}

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ["tabular-nums"],
  },
});
