import React from "react";
import FirmwareUpdateBanner from "~/renderer/components/FirmwareUpdateBanner";
import { OsUpdateBanner } from "../OsUpdateBanner";
import { useTopBarUpdateBannerViewModel } from "./useTopBarUpdateBannerViewModel";

/** The OS update button of the top bar: the new one under `ldmkOsUpdates`, else the legacy one. */
export function TopBarUpdateBanner() {
  const { isOsUpdatesEnabled } = useTopBarUpdateBannerViewModel();
  return isOsUpdatesEnabled ? <OsUpdateBanner placement="portfolio" /> : <FirmwareUpdateBanner />;
}
