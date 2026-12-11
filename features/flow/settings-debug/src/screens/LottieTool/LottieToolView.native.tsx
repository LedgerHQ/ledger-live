import React from "react";
import { Box, IconButton, Text } from "@ledgerhq/lumen-ui-rnative";
import { ChevronLeft, ChevronRight } from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { LottieToolTheme } from "./LottieTool.types";
import type { useLottieToolViewModel } from "./useLottieToolViewModel";

const PREVIEW_SURFACE = { light: "white", dark: "black" } as const satisfies Record<
  LottieToolTheme,
  "white" | "black"
>;

export function LottieToolView({
  modelRow,
  animationRow,
  previous,
  next,
  previews,
  isFirst,
  isLast,
  onPrevious,
  onNext,
}: Readonly<ReturnType<typeof useLottieToolViewModel>>) {
  return (
    <Box lx={{ gap: "s16" }}>
      <SettingsSection>
        <SettingsRow {...modelRow} />
        <SettingsRow {...animationRow} />
      </SettingsSection>
      <Box
        lx={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: "s16" }}
      >
        <IconButton
          appearance="gray"
          icon={ChevronLeft}
          accessibilityLabel={previous}
          disabled={isFirst}
          onPress={onPrevious}
        />
        <IconButton
          appearance="gray"
          icon={ChevronRight}
          accessibilityLabel={next}
          disabled={isLast}
          onPress={onNext}
        />
      </Box>
      {previews.map(({ theme, title, animation }) => (
        <Box key={theme} lx={{ paddingHorizontal: "s16", gap: "s8" }}>
          <Text typography="body2SemiBold" lx={{ color: "base" }}>
            {title}
          </Text>
          <Box
            lx={{ backgroundColor: PREVIEW_SURFACE[theme], borderRadius: "md", overflow: "hidden" }}
          >
            {animation}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
