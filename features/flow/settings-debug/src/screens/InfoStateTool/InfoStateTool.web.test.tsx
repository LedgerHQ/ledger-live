import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describeInfoStateTool } from "../../testing/infoStateToolScenarios";

describeInfoStateTool({
  platform: "desktop",
  render: ui => void render(ui),
  pressTestId: testID => userEvent.click(screen.getByTestId(testID)),
  pressText: text => userEvent.click(screen.getByText(text)),
  hasText: text => screen.queryByText(text) !== null,
  hasTestId: testID => screen.queryByTestId(testID) !== null,
});
