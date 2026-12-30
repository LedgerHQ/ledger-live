import React from "react";
import { BottomSheetHeader, Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { Copy } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "@shared/i18n";
import type { AddAgentViewProps } from "./types";
import { AgentLogoCollage } from "../../components/AgentLogoCollage";
import { AgentsSheet } from "../../components/AgentsSheet";

export function AddAgentView({ isOpen, onClose, prompt, onCopyPrompt }: AddAgentViewProps) {
  const { t } = useTranslation();
  return (
    <AgentsSheet isOpen={isOpen} onClose={onClose} testID="agent-intent-add-agent-sheet">
      <BottomSheetHeader
        density="expanded"
        title={t("agentIntent.hub.register.title")}
        description={t("agentIntent.hub.register.description")}
      />
      <Box lx={{ gap: "s40", paddingTop: "s16" }}>
        <Box lx={{ gap: "s16" }}>
          <AgentLogoCollage />
          <Box lx={{ padding: "s16", borderRadius: "lg", backgroundColor: "mutedTransparent" }}>
            <Text typography="body2" lx={{ color: "base" }} testID="agent-intent-add-agent-prompt">
              {prompt}
            </Text>
          </Box>
        </Box>
        <Button
          appearance="base"
          size="lg"
          icon={Copy}
          isFull
          onPress={onCopyPrompt}
          testID="agent-intent-add-agent-copy-prompt"
        >
          {t("agentIntent.hub.empty.copy")}
        </Button>
      </Box>
    </AgentsSheet>
  );
}
