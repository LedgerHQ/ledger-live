import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { describeMockAccountsTool } from "../../testing/mockAccountsToolScenarios";

describeMockAccountsTool({
  platform: "mobile",
  render: ui => void render(ui),
  press: async testID => fireEvent.press(screen.getByTestId(testID)),
  pressRowButton: async (testID, label) =>
    fireEvent.press(within(screen.getByTestId(testID)).getByText(label)),
  type: async (testID, text) => fireEvent.changeText(screen.getByTestId(testID), text),
  findByText: text => screen.findByText(text),
  findByTestId: testID => screen.findByTestId(testID),
  getByTestId: testID => screen.getByTestId(testID),
  queryByTestId: testID => screen.queryByTestId(testID),
});
