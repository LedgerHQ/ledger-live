import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { Pressable, Pulse } from "@ledgerhq/lumen-ui-rnative";
import { useStyleSheet } from "@ledgerhq/lumen-ui-rnative/styles";
import type { DeviceStatusGlyph } from "./DeviceStatus.types";
import { GLYPHS, type Tone } from "./deviceStatusVisuals";

const AVATAR_SIZE = 48;
const PULSE_DURATION_MS = 1300;

export function DeviceStatusAvatar({
  glyph,
  tone,
  pulseKey,
  accessibilityLabel,
  onPress,
}: Readonly<{
  glyph: DeviceStatusGlyph;
  tone: Tone;
  pulseKey: string;
  accessibilityLabel: string;
  onPress: () => void;
}>) {
  const previousKey = useRef(pulseKey);
  const [isPulsing, setIsPulsing] = useState(false);

  useEffect(() => {
    if (previousKey.current === pulseKey) return;
    previousKey.current = pulseKey;
    setIsPulsing(true);
    const timeout = setTimeout(() => setIsPulsing(false), PULSE_DURATION_MS);
    return () => clearTimeout(timeout);
  }, [pulseKey]);

  const styles = useStyleSheet(
    theme => ({
      button: {
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        borderRadius: theme.borderRadius.full,
        alignItems: "center" as const,
        justifyContent: "center" as const,
        backgroundColor: theme.colors.bg.muted,
      },
      overlay: { position: "absolute" as const, top: 0, left: 0, right: 0, bottom: 0 },
      ring: {
        flex: 1,
        borderRadius: theme.borderRadius.full,
        borderWidth: 2,
        borderColor: theme.colors.border[tone],
      },
    }),
    [tone],
  );
  const Glyph = GLYPHS[glyph];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID="topbar-device-status"
    >
      <View style={styles.button}>
        <Glyph size={24} />
        <Pulse animate={isPulsing} timing={{ duration: 300 }} style={styles.overlay}>
          <View style={styles.ring} pointerEvents="none" />
        </Pulse>
      </View>
    </Pressable>
  );
}
