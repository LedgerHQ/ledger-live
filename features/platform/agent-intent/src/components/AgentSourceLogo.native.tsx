import React from "react";
import { View } from "react-native";
import { SvgXml } from "react-native-svg";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { Apps } from "@ledgerhq/lumen-ui-rnative/symbols";
import { AGENT_SOURCE_LOGOS } from "./agentSourceLogos";

const APP_ICON_RADIUS = { 16: 4, 20: 4, 40: 9 } as const;

type AgentSourceLogoProps = Readonly<{ source: string; size: keyof typeof APP_ICON_RADIUS }>;

export function AgentSourceLogo({ source, size }: AgentSourceLogoProps) {
  const { theme } = useTheme();
  const logo = Object.hasOwn(AGENT_SOURCE_LOGOS, source) ? AGENT_SOURCE_LOGOS[source] : undefined;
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
        borderRadius: logo.kind === "app-icon" ? APP_ICON_RADIUS[size] : 0,
      }}
      testID={`agent-intent-source-logo-${source}`}
    >
      <SvgXml xml={logo.xml} width={size} height={size} color={theme?.colors.text.base} />
    </View>
  );
}
