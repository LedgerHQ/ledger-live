import React from "react";
import { useIsNewSettingsEnabled } from "@features/flow-settings";
import { isDmkError, type DmkError } from "@ledgerhq/live-dmk-desktop";
import { useTranslation } from "react-i18next";

const PROVIDER_ERRORS = new Set(["FirmwareNotRecognized"]);

type ProviderErrorDescriptionProps = Readonly<{ errorName: string; dataTestId?: string }>;

export function getProviderErrorName(error: Error | DmkError): string | null {
  const name = isDmkError(error) ? error._tag : error.name;
  return PROVIDER_ERRORS.has(name) ? name : null;
}

export function ProviderErrorDescription({ errorName, dataTestId }: ProviderErrorDescriptionProps) {
  const { t } = useTranslation();
  const isNewSettingsEnabled = useIsNewSettingsEnabled();
  const description = isNewSettingsEnabled ? "descriptionNewSettings" : "description";

  return <span data-testid={dataTestId}>{t(`errors.${errorName}.${description}`)}</span>;
}
