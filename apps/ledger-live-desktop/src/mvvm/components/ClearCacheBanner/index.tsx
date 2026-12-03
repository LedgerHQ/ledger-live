import React from "react";
import { useClearCacheBannerViewModel } from "./useClearCacheBannerViewModel";
import { ClearCacheBannerView } from "./ClearCacheBannerView";

type ClearCacheBannerProps = Readonly<{
  className?: string;
}>;

export function ClearCacheBanner({ className }: ClearCacheBannerProps) {
  const viewModel = useClearCacheBannerViewModel();
  return <ClearCacheBannerView viewModel={viewModel} className={className} />;
}
