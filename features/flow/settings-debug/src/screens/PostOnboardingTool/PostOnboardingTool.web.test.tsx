import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describePostOnboardingTool } from "../../testing/postOnboardingToolScenarios";

describePostOnboardingTool({
  platform: "desktop",
  render: ui => void render(ui),
  pressRow: testID => userEvent.click(screen.getByTestId(testID)),
  pressRowButton: (testID, label) =>
    userEvent.click(within(screen.getByTestId(testID)).getByRole("button", { name: label })),
});
