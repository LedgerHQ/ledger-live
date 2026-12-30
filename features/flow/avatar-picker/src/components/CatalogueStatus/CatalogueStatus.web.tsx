import React from "react";
import { Banner, Button } from "@ledgerhq/lumen-ui-react";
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
      <div className="self-stretch" data-testid="avatar-picker-loading">
        <progress className="sr-only" aria-busy="true" aria-label={loadingLabel} />
        <div aria-hidden className="pointer-events-none">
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
        </div>
      </div>
    );
  }

  return (
    <Banner
      appearance="error"
      title={errorLabel}
      primaryAction={
        <Button appearance="gray" size="sm" onClick={onRetry} data-testid="avatar-picker-retry">
          {retryLabel}
        </Button>
      }
      role="alert"
      data-testid="avatar-picker-error"
    />
  );
}
