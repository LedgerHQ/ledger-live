import React from "react";
import { Banner, Button } from "@ledgerhq/lumen-ui-react";
import type { ClearCacheBannerViewModel } from "./useClearCacheBannerViewModel";

export type ClearCacheBannerViewProps = Readonly<{
  viewModel: ClearCacheBannerViewModel;
  className?: string;
}>;

export function ClearCacheBannerView({ viewModel, className }: ClearCacheBannerViewProps) {
  const { isVisible, isLoading, title, description, ctaLabel, onClearCache } = viewModel;

  if (!isVisible) return null;

  return (
    <Banner
      className={className}
      appearance="warning"
      title={title}
      description={description}
      data-testid="clear-cache-banner"
      primaryAction={
        <Button
          appearance="transparent"
          size="sm"
          loading={isLoading}
          disabled={isLoading}
          onClick={onClearCache}
          data-testid="clear-cache-banner-cta"
        >
          {ctaLabel}
        </Button>
      }
    />
  );
}
