import React from "react";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTranslation } from "@shared/i18n";
import type { MoreProposals } from "./AgentDetail.types";

export function MoreProposalsFooter({ isLoading, hasFailed, onLoad }: MoreProposals) {
  const { t } = useTranslation();
  if (hasFailed) {
    return (
      <Box lx={{ alignItems: "center", gap: "s8" }} testID="agent-intent-more-proposals-failed">
        <Text typography="body3" lx={{ color: "error" }}>
          {t("agentIntent.detail.moreProposalsFailed")}
        </Text>
        <Button appearance="gray" size="sm" onPress={onLoad}>
          {t("agentIntent.error.retry")}
        </Button>
      </Box>
    );
  }
  return (
    <Button appearance="gray" size="md" loading={isLoading} onPress={onLoad}>
      {t("agentIntent.detail.moreProposals")}
    </Button>
  );
}
