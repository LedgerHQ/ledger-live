import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { describeRemoveAllAccountsRow } from "../../testing/removeAllAccountsRowScenarios";

describeRemoveAllAccountsRow({
  platform: "mobile",
  render: ui => void render(ui),
  press: async testID => fireEvent.press(screen.getByTestId(testID)),
  pressButton: async (testID, label) =>
    fireEvent.press(within(screen.getByTestId(testID)).getByText(label)),
});
