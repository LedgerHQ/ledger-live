import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describeRemoveAllAccountsRow } from "../../testing/removeAllAccountsRowScenarios";

describeRemoveAllAccountsRow({
  platform: "desktop",
  render: ui => void render(ui),
  press: testID => userEvent.click(screen.getByTestId(testID)),
  pressButton: (testID, label) =>
    userEvent.click(within(screen.getByTestId(testID)).getByRole("button", { name: label })),
});
