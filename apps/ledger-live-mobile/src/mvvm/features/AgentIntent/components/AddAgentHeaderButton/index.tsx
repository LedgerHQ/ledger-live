import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-rnative";
import { Plus } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "~/context/Locale";
import { useAddAgentHeaderButtonViewModel } from "./useAddAgentHeaderButtonViewModel";

export function AddAgentHeaderButton() {
  const { t } = useTranslation();
  const { onAddAgent } = useAddAgentHeaderButtonViewModel();
  return (
    <IconButton
      icon={Plus}
      appearance="no-background"
      size="md"
      accessibilityLabel={t("agentIntent.hub.addAgent")}
      onPress={onAddAgent}
      testID="agent-intent-add-agent"
    />
  );
}
