import React from "react";
import { getProductName } from "@ledgerhq/devices";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import { useTranslation } from "~/context/Locale";
import { DeviceActionContent } from "LLM/components/DeviceActionContent";

type SimplifiedTransactionConfirmProps = Readonly<{
  deviceModelId: DeviceModelId;
  deviceName?: string;
  title?: string;
}>;

export function SimplifiedTransactionConfirm({
  deviceModelId,
  deviceName,
  title,
}: SimplifiedTransactionConfirmProps) {
  const { t } = useTranslation();

  return (
    <DeviceActionContent
      action="continue"
      description={t("send.newSendFlow.sign.description")}
      deviceModelId={deviceModelId}
      deviceName={deviceName}
      testID="send-signature-prompt"
      title={title ?? t("send.newSendFlow.sign.title", { wording: getProductName(deviceModelId) })}
    />
  );
}
