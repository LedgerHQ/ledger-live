import React, { useState } from "react";
import { BackHandler } from "react-native";
import { act, screen, userEvent } from "@testing-library/react-native";
import { renderWithProviders } from "@features/platform-agent-intent/testing";
import { AddAgent } from "./AddAgent";
import { buildAgentSetupPrompt } from "../../agentSetupPrompt";

const AGENT_APP_URL = "https://app.agents.ledger.com";
const PROMPT = buildAgentSetupPrompt(AGENT_APP_URL);

const sheet = () => screen.getByTestId("agent-intent-add-agent-sheet");

function renderAddAgent({ isCopied = true } = {}) {
  const onCopyPrompt = jest.fn(() => Promise.resolve(isCopied));
  function App() {
    const [isOpen, setIsOpen] = useState(true);
    return (
      <AddAgent
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        agentAppUrl={AGENT_APP_URL}
        onCopyPrompt={onCopyPrompt}
      />
    );
  }
  renderWithProviders(<App />);
  return { user: userEvent.setup(), onCopyPrompt };
}

describe("AddAgent (Native)", () => {
  it("should show the agent logos and the whole prompt to give to the agent", () => {
    renderAddAgent();

    expect(
      screen.getByTestId("agent-intent-logo-collage", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.getByText(PROMPT).props.numberOfLines).toBeUndefined();
  });

  it("should copy the prompt and close", async () => {
    const { user, onCopyPrompt } = renderAddAgent();

    await user.press(screen.getByText("Copy prompt"));

    expect(onCopyPrompt).toHaveBeenCalledTimes(1);
    expect(onCopyPrompt).toHaveBeenCalledWith(PROMPT);
    expect(sheet()).toBeCollapsed();
  });

  it("should stay open when the copy fails", async () => {
    const { user, onCopyPrompt } = renderAddAgent({ isCopied: false });

    await user.press(screen.getByText("Copy prompt"));

    expect(onCopyPrompt).toHaveBeenCalledTimes(1);
    expect(sheet()).toBeExpanded();
  });

  it("should close without copying when it is dismissed", async () => {
    const { user, onCopyPrompt } = renderAddAgent();

    await user.press(screen.getByTestId("agent-intent-add-agent-sheet-dismiss"));

    expect(sheet()).toBeCollapsed();
    expect(onCopyPrompt).not.toHaveBeenCalled();
  });

  it("should keep its content until the closing animation ends", async () => {
    const { user } = renderAddAgent();

    await user.press(screen.getByTestId("agent-intent-add-agent-sheet-dismiss"));
    expect(screen.getByText(PROMPT)).toBeVisible();

    await user.press(screen.getByTestId("agent-intent-add-agent-sheet-hidden"));
    expect(screen.queryByText(PROMPT)).toBeNull();
  });

  it("should close with the Android back button", () => {
    renderAddAgent();
    const [, onBackPress] = jest.mocked(BackHandler.addEventListener).mock.calls.at(-1) ?? [];

    let isHandled: boolean | null | undefined;
    act(() => {
      isHandled = onBackPress?.({ type: "hardwareBackPress", timeStamp: 0 });
    });

    expect(isHandled).toBe(true);
    expect(sheet()).toBeCollapsed();
  });
});
