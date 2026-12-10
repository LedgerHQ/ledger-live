import React from "react";
import { screen, userEvent } from "@testing-library/react-native";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { AddAgent } from "./AddAgent";
import { buildAgentSetupPrompt } from "../../agentSetupPrompt";

const AGENT_APP_URL = "https://app.agents.ledger.com";

function renderAddAgent() {
  const props = { agentAppUrl: AGENT_APP_URL, onCopyPrompt: jest.fn(), onHowItWorks: jest.fn() };
  renderWithProviders(<AddAgent {...props} />);
  return props;
}

describe("AddAgent (Native)", () => {
  it("should show the registration prompt to give to the agent", () => {
    renderAddAgent();

    expect(screen.getByText("Register a new agent")).toBeVisible();
    expect(screen.getByText(buildAgentSetupPrompt(AGENT_APP_URL))).toBeVisible();
  });

  it("should copy the prompt", async () => {
    const user = userEvent.setup();
    const { onCopyPrompt } = renderAddAgent();

    await user.press(screen.getByTestId("agent-intent-copy-prompt"));

    expect(onCopyPrompt).toHaveBeenCalledWith(buildAgentSetupPrompt(AGENT_APP_URL));
  });

  it("should open the guide", async () => {
    const user = userEvent.setup();
    const { onHowItWorks } = renderAddAgent();

    await user.press(screen.getByText("See how it works"));

    expect(onHowItWorks).toHaveBeenCalledTimes(1);
  });
});
