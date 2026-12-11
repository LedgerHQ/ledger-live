import React from "react";
import {
  CardContent,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  Pressable,
  useTheme,
} from "@ledgerhq/lumen-ui-rnative";
import { ChevronRight } from "@ledgerhq/lumen-ui-rnative/symbols";
import { setupInfoTestIds } from "../../../../../testIds";
import { setupCardBackground } from "../../../../../logic/setupCardColors";
import type { InfoCardProps } from "../types";

export function InfoCard({ title, onPress }: InfoCardProps) {
  const { colorScheme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      testID={setupInfoTestIds.card}
      style={({ pressed }) => ({
        overflow: "hidden",
        borderRadius: 16,
        backgroundColor: setupCardBackground(colorScheme, pressed),
      })}
    >
      <CardHeader>
        <CardLeading>
          <CardContent>
            <CardContentTitle>{title}</CardContentTitle>
          </CardContent>
        </CardLeading>
        <CardTrailing>
          <ChevronRight size={24} color="muted" testID={setupInfoTestIds.cardChevron} />
        </CardTrailing>
      </CardHeader>
    </Pressable>
  );
}
