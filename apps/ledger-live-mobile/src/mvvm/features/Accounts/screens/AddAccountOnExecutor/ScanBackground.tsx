import React from "react";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import Animation from "~/components/Animation";
import GradientContainer from "~/components/GradientContainer";
import lottie from "~/animations/lottie.json";

const GLOW_SCALE = 1.4;

export function ScanBackground() {
  const { theme } = useTheme();

  return (
    <GradientContainer
      color={theme.colors.bg.canvas}
      startOpacity={1}
      endOpacity={0}
      containerStyle={{
        borderRadius: 0,
        position: "absolute",
        bottom: 0,
        left: 0,
        width: "100%",
        transform: [{ scale: GLOW_SCALE }],
        transformOrigin: "bottom",
      }}
      gradientStyle={{ zIndex: 1 }}
    >
      <Animation style={{ width: "100%" }} source={lottie} />
    </GradientContainer>
  );
}
