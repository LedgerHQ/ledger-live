import React from "react";
import { Image } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { AgentSourceLogo } from "@features/platform-agent-intent/native";
import blurredClaudeCode from "../assets/blurred-claude-code.webp";
import blurredHermes from "../assets/blurred-hermes.webp";
import blurredOpenaiDots from "../assets/blurred-openai-dots.webp";

const COLLAGE = { width: 332, height: 124 } as const;
const VERTICAL_MARGIN = 10.5;
const TILE_RADIUS_RATIO = 0.27;
const LOGO_RATIO = 0.62;

const BLURRED_LOGOS = [
  { source: "claude-code", image: blurredClaudeCode, start: 262, top: 83, size: 17, opacity: 0.9 },
  {
    source: "hermes",
    image: blurredHermes,
    start: 31,
    top: 81,
    size: 20,
    opacity: 0.75,
    isMono: true,
  },
  { source: "openai-dots", image: blurredOpenaiDots, start: 136, top: 25, size: 26, opacity: 0.4 },
];

const TILES = [
  { source: "openclaw", start: 75, top: 7, size: 40 },
  { source: "muse", start: 59, top: 67.5, size: 51, logoRatio: 0.727 },
  { source: "hermes", start: 204, top: 1.5, size: 41 },
  { source: "claude-duet", start: 261, top: 25, size: 53 },
  { source: "openai-dots", start: 209, top: 80, size: 44 },
  { source: "grok-bot", start: 133, top: 38, size: 65 },
  { source: "claude-code", start: 14, top: 17.5, size: 36 },
  { source: "codex", start: 303, top: 66, size: 27 },
];

export function AgentLogoCollage() {
  const { theme } = useTheme();
  return (
    <Box
      style={{ ...COLLAGE, marginVertical: VERTICAL_MARGIN }}
      lx={{ alignSelf: "center" }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="agent-intent-logo-collage"
    >
      {BLURRED_LOGOS.map(({ source, image, start, top, size, opacity, isMono }) => (
        <Image
          key={source}
          source={image}
          style={{ position: "absolute", start, top, width: size, height: size, opacity }}
          tintColor={isMono ? theme.colors.text.base : undefined}
        />
      ))}
      {TILES.map(({ source, start, top, size, logoRatio = LOGO_RATIO }) => (
        <Box
          key={source}
          style={{
            position: "absolute",
            start,
            top,
            width: size,
            height: size,
            borderRadius: size * TILE_RADIUS_RATIO,
          }}
          lx={{
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "canvas",
            boxShadow: "sm",
          }}
        >
          <AgentSourceLogo source={source} size={size * logoRatio} />
        </Box>
      ))}
    </Box>
  );
}
