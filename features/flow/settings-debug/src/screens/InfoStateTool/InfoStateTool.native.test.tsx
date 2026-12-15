import { fireEvent, render, screen } from "@testing-library/react-native";
import { describeInfoStateTool } from "../../testing/infoStateToolScenarios";

describeInfoStateTool({
  platform: "mobile",
  render: ui => void render(ui),
  pressTestId: async testID => fireEvent.press(screen.getByTestId(testID)),
  pressText: async text => fireEvent.press(screen.getByText(text)),
  hasText: text => screen.queryByText(text) !== null,
  hasTestId: testID => screen.queryByTestId(testID) !== null,
});
