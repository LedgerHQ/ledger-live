import React from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { IconButton } from "@ledgerhq/lumen-ui-rnative";
import { Plus } from "@ledgerhq/lumen-ui-rnative/symbols";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import type { AgentIntentNavigatorParamList } from "../../types";

export function AddAgentHeaderButton() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<AgentIntentNavigatorParamList>>();
  return (
    <IconButton
      icon={Plus}
      appearance="no-background"
      size="md"
      accessibilityLabel={t("agentIntent.hub.addAgent")}
      onPress={() => navigation.navigate(ScreenName.AgentIntentAddAgent)}
      testID="agent-intent-add-agent"
    />
  );
}
