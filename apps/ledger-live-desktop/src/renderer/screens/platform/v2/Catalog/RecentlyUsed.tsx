import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@ledgerhq/lumen-ui-react";
import { Clock } from "@ledgerhq/lumen-ui-react/symbols";
import { RecentlyUsed as RecentlyUsedType } from "@ledgerhq/live-common/wallet-api/react/types";
import { HorizontalScroll } from "@shared/ui-horizontal-scroll/web";
import { SectionHeader } from "./SectionHeader";
import { MinimumCard } from "./Card";
import { Disclaimer } from "../hooks";

export function RecentlyUsed({
  recentlyUsed,
  disclaimer,
}: {
  recentlyUsed: Pick<RecentlyUsedType, "data" | "clear">;
  disclaimer: Pick<Disclaimer, "onSelect">;
}) {
  const { t } = useTranslation();

  return (
    <div className="mb-16 flex flex-col">
      <SectionHeader icon={Clock} renderRight={() => <ClearAll onClick={recentlyUsed.clear} />}>
        {t("platform.catalog.section.recentlyUsed")}
      </SectionHeader>

      <HorizontalScroll>
        <div className="flex w-max items-stretch gap-8 p-2">
          {recentlyUsed.data.map(m => (
            <div key={m.id} className="w-[275px] shrink-0">
              <MinimumCard manifest={m} onClick={disclaimer.onSelect} />
            </div>
          ))}
        </div>
      </HorizontalScroll>
    </div>
  );
}

function ClearAll({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();

  return (
    <Button appearance="no-background" size="sm" onClick={onClick} className="text-interactive">
      {t("common.clearAll")}
    </Button>
  );
}
