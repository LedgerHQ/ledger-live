import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { createFakePostOnboardingToolPort } from "../../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../../testing/i18nWrapper";
import { describePostOnboardingTool } from "../../testing/postOnboardingToolScenarios";
import { PostOnboardingTool } from "./PostOnboardingTool";

describePostOnboardingTool({
  platform: "desktop",
  render: ui => void render(ui),
  pressRow: testID => userEvent.click(screen.getByTestId(testID)),
  pressRowButton: (testID, label) =>
    userEvent.click(within(screen.getByTestId(testID)).getByRole("button", { name: label })),
});

describe("PostOnboardingTool header on desktop", () => {
  it("shows the title and a back arrow that leaves the tool", async () => {
    const onBack = jest.fn();
    render(
      <I18nWrapper>
        <PostOnboardingTool port={createFakePostOnboardingToolPort()} onBack={onBack} />
      </I18nWrapper>,
    );

    await userEvent.click(screen.getByLabelText("Back"));

    expect(screen.getByText("postOnboarding")).toBeTruthy();
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
