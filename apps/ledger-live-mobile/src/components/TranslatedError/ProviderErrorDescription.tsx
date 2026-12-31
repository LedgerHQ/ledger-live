import React from "react";
import { useIsNewSettingsEnabled } from "@features/flow-settings";
import { isDmkError, type DmkError } from "@ledgerhq/live-dmk-mobile";
import { Text } from "react-native";
import { useTranslation } from "~/context/Locale";

const PROVIDER_ERRORS = new Set([
  "FirmwareNotRecognized",
  "InvalidGetFirmwareMetadataResponseError",
]);

type ProviderErrorDescriptionProps = Readonly<{ errorName: string }>;

export function getProviderErrorName(error: Error | DmkError): string | null {
  const name = isDmkError(error) ? error._tag : error.name;
  return PROVIDER_ERRORS.has(name) ? name : null;
}

export function ProviderErrorDescription({ errorName }: ProviderErrorDescriptionProps) {
  const { t } = useTranslation();
  const isNewSettingsEnabled = useIsNewSettingsEnabled();
  const description = isNewSettingsEnabled ? "descriptionNewSettings" : "description";

  return <Text>{t(`errors.${errorName}.${description}`)}</Text>;
}
