import React from "react";
import { Tag } from "@ledgerhq/lumen-ui-rnative";
import type { AgentIntentRecordStatus } from "@domain/entity-agent-intent";
import { useTranslation } from "@shared/i18n";
import { intentStatusAppearance, isKnownIntentStatus } from "../display/intentStatus";

export function IntentStatusTag({ status }: Readonly<{ status: AgentIntentRecordStatus }>) {
  const { t } = useTranslation();
  return (
    <Tag
      size="sm"
      appearance={intentStatusAppearance(status)}
      label={isKnownIntentStatus(status) ? t(`agentIntent.status.${status}`) : status}
    />
  );
}
