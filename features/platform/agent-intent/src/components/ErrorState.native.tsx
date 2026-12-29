import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import { InfoState } from "@shared/ui-info-state";

type ErrorStateProps = Readonly<{
  title?: string;
  description?: string;
  retryLabel?: string;
  onRetry: () => void;
  onClose?: () => void;
}>;

export function ErrorState({ title, description, retryLabel, onRetry, onClose }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <Box lx={{ flex: 1, paddingHorizontal: "s16" }}>
      <InfoState
        preset="error"
        title={title ?? t("agentIntent.error.title")}
        description={description}
        primaryCta={{ label: retryLabel ?? t("agentIntent.error.retry"), onPress: onRetry }}
        secondaryCta={onClose ? { label: t("common.close"), onPress: onClose } : undefined}
        testID="agent-intent-error"
      />
    </Box>
  );
}
