import React, { type ReactElement } from "react";
import { ScrollView, type RefreshControlProps } from "react-native";
import { Box, Button, IconButton, Text } from "@ledgerhq/lumen-ui-rnative";
import { Copy } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "@shared/i18n";

export type AgentSetupPromptViewProps = Readonly<{
  title: string;
  prompt: string;
  onCopyPrompt: () => void;
  onHowItWorks: () => void;
  testID: string;
  refreshControl?: ReactElement<RefreshControlProps>;
}>;

export function AgentSetupPromptView({
  title,
  prompt,
  onCopyPrompt,
  onHowItWorks,
  testID,
  refreshControl,
}: AgentSetupPromptViewProps) {
  const { t } = useTranslation();
  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={refreshControl}
      testID={testID}
    >
      <Box
        lx={{ flex: 1, alignItems: "center", justifyContent: "center", gap: "s16", padding: "s16" }}
      >
        <Box lx={{ alignItems: "center", gap: "s8" }}>
          <Text typography="heading5SemiBold" lx={{ color: "base", textAlign: "center" }}>
            {title}
          </Text>
          <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
            {t("agentIntent.hub.empty.description")}
          </Text>
        </Box>
        <Box lx={{ width: "full", alignItems: "center", gap: "s4" }}>
          <Box
            lx={{
              width: "full",
              flexDirection: "row",
              alignItems: "center",
              gap: "s8",
              padding: "s16",
              borderRadius: "lg",
              backgroundColor: "mutedTransparent",
            }}
          >
            <Text
              typography="body2"
              lx={{ flex: 1, color: "base" }}
              testID="agent-intent-empty-prompt"
            >
              {prompt}
            </Text>
            <IconButton
              icon={Copy}
              size="sm"
              accessibilityLabel={t("agentIntent.hub.empty.copy")}
              onPress={onCopyPrompt}
              testID="agent-intent-copy-prompt"
            />
          </Box>
          <Text typography="body4" lx={{ color: "muted", textAlign: "center" }}>
            {t("agentIntent.hub.empty.copyHint")}
          </Text>
        </Box>
        <Button
          appearance="transparent"
          size="lg"
          onPress={onHowItWorks}
          testID="agent-intent-how-it-works"
        >
          {t("agentIntent.hub.empty.howItWorks")}
        </Button>
      </Box>
    </ScrollView>
  );
}
