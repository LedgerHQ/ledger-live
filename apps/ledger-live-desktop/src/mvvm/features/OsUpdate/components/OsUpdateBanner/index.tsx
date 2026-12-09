import React from "react";
import { OsUpdateBanner as OsUpdateBannerBlock } from "@features/flow-device-os-update/web";
import {
  useOsUpdateBannerViewModel,
  type OsUpdateBannerContainerProps,
} from "./useOsUpdateBannerViewModel";

export function OsUpdateBanner(props: OsUpdateBannerContainerProps) {
  const { isHidden, ...banner } = useOsUpdateBannerViewModel(props);
  if (isHidden) return null;
  return <OsUpdateBannerBlock placement={props.placement} {...banner} />;
}
