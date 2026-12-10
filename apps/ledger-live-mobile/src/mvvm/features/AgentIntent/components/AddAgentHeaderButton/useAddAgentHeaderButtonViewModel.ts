import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ScreenName } from "~/const";
import type { AgentIntentNavigatorParamList } from "../../types";

export function useAddAgentHeaderButtonViewModel() {
  const navigation = useNavigation<NativeStackNavigationProp<AgentIntentNavigatorParamList>>();
  const onAddAgent = useCallback(
    () => navigation.navigate(ScreenName.AgentIntentAddAgent),
    [navigation],
  );
  return { onAddAgent };
}
