import React from "react";
import { Banner, Box, Button } from "@ledgerhq/lumen-ui-rnative";
import { placeholderColors, placeholderIconRows } from "../../logic/placeholders";
import { AvatarOptionPlaceholder } from "../AvatarOption/AvatarOption";
import {
  ColorSwatchesFrame,
  IconGridFrame,
  IconRowFrame,
  OptionsFrame,
} from "../CatalogueFrames/CatalogueFrames";
import type { CatalogueStatusProps } from "./CatalogueStatus.types";

export function CatalogueStatus({
  status,
  loadingLabel,
  errorLabel,
  retryLabel,
  onRetry,
}: CatalogueStatusProps) {
  if (status === "loading") {
    return (
      <Box
        lx={{ alignSelf: "stretch" }}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={loadingLabel}
        accessibilityState={{ busy: true }}
        testID="avatar-picker-loading"
      >
        <Box
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <OptionsFrame>
            <IconGridFrame>
              {placeholderIconRows.map(row => (
                <IconRowFrame key={row[0]}>
                  {row.map(id => (
                    <AvatarOptionPlaceholder key={id} size="md" />
                  ))}
                </IconRowFrame>
              ))}
            </IconGridFrame>
            <ColorSwatchesFrame>
              {placeholderColors.map(id => (
                <AvatarOptionPlaceholder key={id} size="sm" />
              ))}
            </ColorSwatchesFrame>
          </OptionsFrame>
        </Box>
      </Box>
    );
  }

  return (
    <Banner
      appearance="error"
      title={errorLabel}
      primaryAction={
        <Button appearance="gray" size="sm" onPress={onRetry} testID="avatar-picker-retry">
          {retryLabel}
        </Button>
      }
      accessibilityRole="alert"
      testID="avatar-picker-error"
    />
  );
}
