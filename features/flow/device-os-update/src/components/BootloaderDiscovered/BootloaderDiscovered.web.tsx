import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { InfoState } from "@shared/ui-info-state";
import { useTranslation } from "@shared/i18n";
import {
  useBootloaderDiscoveredViewModel,
  type BootloaderDiscoveredProps,
} from "./useBootloaderDiscoveredViewModel";

export function BootloaderDiscovered(props: BootloaderDiscoveredProps) {
  const { t } = useTranslation();
  const { onContinue } = useBootloaderDiscoveredViewModel(props);

  return (
    <div
      className="flex size-full flex-col items-center justify-center gap-24"
      data-testid="os-update-bootloader-discovered"
    >
      <InfoState
        preset="text"
        size="hug"
        title={t("osUpdates.bootloaderDiscovered.title")}
        description={t("osUpdates.bootloaderDiscovered.description")}
      />
      <Button appearance="base" size="md" onClick={onContinue}>
        {t("osUpdates.bootloaderDiscovered.continue")}
      </Button>
    </div>
  );
}
