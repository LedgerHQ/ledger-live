import React from "react";
import { Download } from "@ledgerhq/lumen-ui-react/symbols";
import { MinimumCard } from "./Card";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { useNavigate } from "react-router";
import { HorizontalScroll } from "@shared/ui-horizontal-scroll/web";
import { SectionHeader } from "./SectionHeader";
import { useTranslation } from "react-i18next";

export function LocalLiveAppSection({ localLiveApps }: { localLiveApps: LiveAppManifest[] }) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="mb-16 flex flex-col">
      <SectionHeader icon={Download}>{t("platform.catalog.section.locallyLoaded")}</SectionHeader>
      <HorizontalScroll>
        <div className="flex w-max items-stretch gap-8 p-2">
          {localLiveApps.map(manifest => (
            <div key={manifest.id} className="w-[275px] shrink-0">
              <MinimumCard
                manifest={manifest}
                onClick={(manifest: LiveAppManifest) => navigate(`/platform/${manifest.id}`)}
              />
            </div>
          ))}
        </div>
      </HorizontalScroll>
    </div>
  );
}
