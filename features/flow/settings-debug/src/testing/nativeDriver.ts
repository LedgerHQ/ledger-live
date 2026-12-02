import { fireEvent, render, screen } from "@testing-library/react-native";
import type { DebugPlatform } from "../model/debugVocabulary";
import type { DebugMenuTestDriver } from "./debugMenuScenarios";

export function createNativeDriver(platform: DebugPlatform): DebugMenuTestDriver {
  return {
    platform,
    render: ui => void render(ui),
    select: async testID => fireEvent.press(screen.getByTestId(testID)),
    type: async (testID, text) => fireEvent.changeText(screen.getByTestId(testID), text),
    queries: {
      getByText: text => screen.getByText(text),
      queryByText: text => screen.queryByText(text),
    },
  };
}
