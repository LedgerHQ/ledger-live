import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { DebugPlatform } from "../model/debugVocabulary";
import type { DebugMenuTestDriver } from "./debugMenuScenarios";

export function createWebDriver(platform: DebugPlatform): DebugMenuTestDriver {
  return {
    platform,
    render: ui => void render(ui),
    select: testID => userEvent.click(screen.getByTestId(testID)),
    type: (testID, text) => userEvent.type(screen.getByTestId(testID), text),
    queries: {
      getByText: text => screen.getByText(text),
      queryByText: text => screen.queryByText(text),
    },
  };
}
