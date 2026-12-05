import React from "react";
import { useTranslation } from "@shared/i18n";
import { StateMessage } from "./StateMessage";

type ErrorStateProps = Readonly<{ description: string; onRetry: () => void }>;

export function ErrorState({ description, onRetry }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <StateMessage
      testID="agent-intent-error"
      title={t("agentIntent.error.title")}
      description={description}
      actionLabel={t("agentIntent.error.retry")}
      onAction={onRetry}
    />
  );
}
