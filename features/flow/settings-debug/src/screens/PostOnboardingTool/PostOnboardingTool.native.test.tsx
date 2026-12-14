import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { describePostOnboardingTool } from "../../testing/postOnboardingToolScenarios";

describePostOnboardingTool({
  platform: "mobile",
  render: ui => void render(ui),
  pressRow: async testID => fireEvent.press(screen.getByTestId(testID)),
  pressRowButton: async (testID, label) =>
    fireEvent.press(within(screen.getByTestId(testID)).getByText(label)),
});
