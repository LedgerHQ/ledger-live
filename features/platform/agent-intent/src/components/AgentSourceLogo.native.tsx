import React from "react";
import { View } from "react-native";
import { SvgXml } from "react-native-svg";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { Apps } from "@ledgerhq/lumen-ui-rnative/symbols";
import { AGENT_SOURCE_LOGOS } from "./agentSourceLogos";

const APP_ICON_RADIUS = 4;

type AgentSourceLogoProps = Readonly<{ source: string; size: 16 }>;

export function AgentSourceLogo({ source, size }: AgentSourceLogoProps) {
  const { theme } = useTheme();
  const logo = AGENT_SOURCE_LOGOS[source];
  if (!logo) {
    return (
      <Box
        style={{ width: size, height: size }}
        lx={{
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "full",
          backgroundColor: "errorTransparent",
        }}
        testID="agent-intent-source-logo-unknown"
      >
        <Apps size={12} />
      </Box>
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        overflow: "hidden",
        borderRadius: logo.kind === "app-icon" ? APP_ICON_RADIUS : 0,
      }}
      testID={`agent-intent-source-logo-${source}`}
    >
      <SvgXml xml={logo.xml} width={size} height={size} color={theme?.colors.text.base} />
    </View>
  );
}
