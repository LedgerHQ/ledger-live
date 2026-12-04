import React from "react";
import { IconButton } from "@ledgerhq/lumen-ui-rnative";
import { Plus } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "~/context/Locale";

const doNothing = () => undefined;

export function AddAgentHeaderButton() {
  const { t } = useTranslation();
  return (
    <IconButton
      icon={Plus}
      appearance="no-background"
      size="md"
      accessibilityLabel={t("agentIntent.hub.addAgent")}
      onPress={doNothing}
      testID="agent-intent-add-agent"
    />
  );
}
