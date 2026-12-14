import React, { type ComponentType } from "react";
import { Tag } from "@ledgerhq/lumen-ui-react";
import { InfoState } from "@shared/ui-info-state";
import { Trans, useTranslation } from "@shared/i18n";
import { BatteryLowIcon } from "./BatteryLowIcon";

type BatteryTooLowContentProps = Readonly<{
  DeviceIcon: ComponentType;
  productName: string;
  percentage: number;
  onCancel: () => void;
}>;

export function BatteryTooLowContent({
  DeviceIcon,
  productName,
  percentage,
  onCancel,
}: BatteryTooLowContentProps) {
  const { t } = useTranslation();

  return (
    <InfoState
      preset="spot"
      spotProps={{ icon: BatteryLowIcon, appearance: "warning" }}
      size="hug"
      title={<Trans i18nKey="osUpdates.batteryTooLow.title" values={{ productName }} />}
      description={<Trans i18nKey="osUpdates.batteryTooLow.description" values={{ productName }} />}
      content={
        <div className="flex justify-center">
          <Tag
            appearance="gray"
            size="md"
            icon={DeviceIcon}
            label={t("osUpdates.batteryTooLow.batteryLevel", { percentage })}
            data-testid="os-update-battery-level"
          />
        </div>
      }
      secondaryCta={{
        label: <Trans i18nKey="osUpdates.batteryTooLow.cancel" />,
        onPress: onCancel,
      }}
      testID="os-update-battery-too-low"
    />
  );
}
