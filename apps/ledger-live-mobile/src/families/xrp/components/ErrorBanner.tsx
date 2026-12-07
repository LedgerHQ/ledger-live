import React, { type ReactNode } from "react";
import { useTranslation } from "~/context/Locale";
import { FullTextBanner } from "./FullTextBanner";

type Props = Readonly<{
  error: Error;
  appearance?: "error" | "warning";
  primaryAction?: ReactNode;
  testID?: string;
}>;

export function ErrorBanner({ error, appearance = "error", primaryAction, testID }: Props) {
  const { t, i18n } = useTranslation();
  const values = { ...error, message: error.message };
  const titleKey = `errors.${error.name}.title`;
  const descriptionKey = `errors.${error.name}.description`;

  return (
    <FullTextBanner
      appearance={appearance}
      title={t(i18n.exists(titleKey) ? titleKey : "errors.generic.title", values)}
      description={i18n.exists(descriptionKey) ? t(descriptionKey, values) : undefined}
      primaryAction={primaryAction}
      testID={testID}
    />
  );
}
