import React from "react";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";

/** A strip that goes from the page colour to transparent, towards `to`. */
export function CanvasFade({
  width,
  height,
  to,
}: Readonly<{ width: number; height: number; to: "top" | "bottom" }>) {
  const { theme } = useTheme();
  const canvas = theme.colors.bg.canvas;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient
          id="fade"
          x1="0"
          y1={to === "top" ? "1" : "0"}
          x2="0"
          y2={to === "top" ? "0" : "1"}
        >
          <Stop offset={0} stopColor={canvas} />
          <Stop offset={1} stopColor={canvas} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#fade)" />
    </Svg>
  );
}
