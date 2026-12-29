import React, { useMemo } from "react";
import { Platform } from "react-native";
import { useTheme as useLumenTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { AGENT_INTENT_SOURCE } from "@features/flow-agent-intent-entry-points";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import {
  createLumenNativeStackNavigator,
  getStackNavigationConfigV4,
} from "LLM/components/Navigation";
import { isAgentIntentBffConfigured } from "./agentIntentBffUrl";
import { AgentIntentAgentScreen } from "./screens/AgentIntentAgent";
import { AgentIntentAgentHistoryScreen } from "./screens/AgentIntentAgentHistory";
import { AgentIntentAddAgentScreen } from "./screens/AgentIntentAddAgent";
import { AgentIntentAgentsScreen } from "./screens/AgentIntentAgents";
import { AgentIntentEnrollmentScreen } from "./screens/AgentIntentEnrollment";
import { AgentIntentPlaceholderScreen } from "./screens/AgentIntentPlaceholder";
import { AgentIntentRequestScreen } from "./screens/AgentIntentRequest";
import type { AgentIntentNavigatorParamList } from "./types";

const Stack = createLumenNativeStackNavigator<AgentIntentNavigatorParamList>();

const withoutBackButton = { renderLeading: () => null };

const transparentHeader = {
  headerShown: true,
  headerTransparent: true,
  headerStyle: { backgroundColor: "transparent" },
} as const;

function AgentIntentStack({ isTabRoot = false }: Readonly<{ isTabRoot?: boolean }>) {
  const { t } = useTranslation();
  const { theme } = useLumenTheme();
  const stackNavigationConfig = useMemo(() => getStackNavigationConfigV4(theme), [theme]);
  const isBffConfigured = isAgentIntentBffConfigured();

  return (
    <Stack.Navigator
      screenOptions={{ ...stackNavigationConfig, gestureEnabled: Platform.OS === "ios" }}
    >
      <Stack.Screen
        name={ScreenName.AgentIntent}
        component={isBffConfigured ? AgentIntentAgentsScreen : AgentIntentPlaceholderScreen}
        initialParams={isTabRoot ? { source: AGENT_INTENT_SOURCE.navBar } : undefined}
        options={{
          ...(isBffConfigured ? transparentHeader : { headerShown: !isTabRoot }),
          title: isBffConfigured ? t("agentIntent.title") : "",
          lumenNavBar: isTabRoot ? withoutBackButton : undefined,
        }}
      />
      <Stack.Screen
        name={ScreenName.AgentIntentAgent}
        component={AgentIntentAgentScreen}
        options={({ route }) => ({ ...transparentHeader, title: route.params.name ?? "" })}
      />
      <Stack.Screen
        name={ScreenName.AgentIntentAgentHistory}
        component={AgentIntentAgentHistoryScreen}
        options={{ headerShown: true, title: t("agentIntent.history.title") }}
      />
      <Stack.Screen
        name={ScreenName.AgentIntentRequest}
        component={AgentIntentRequestScreen}
        options={{ headerShown: true, title: "" }}
      />
      <Stack.Screen
        name={ScreenName.AgentIntentAddAgent}
        component={AgentIntentAddAgentScreen}
        options={{ headerShown: true, title: "" }}
      />
      <Stack.Screen
        name={ScreenName.AgentIntentEnrollment}
        component={AgentIntentEnrollmentScreen}
        options={{ ...transparentHeader, title: "" }}
      />
    </Stack.Navigator>
  );
}

export function AgentIntentNavigator() {
  return <AgentIntentStack />;
}

export function AgentIntentTabNavigator() {
  return <AgentIntentStack isTabRoot />;
}
