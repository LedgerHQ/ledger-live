import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { describeDebugSectionMenu } from "../../testing/debugMenuScenarios";
import { createFakeDebugPort } from "../../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../../testing/i18nWrapper";
import { createWebDriver } from "../../testing/webDriver";
import { DebugSectionMenu } from "./DebugSectionMenu";

describeDebugSectionMenu(createWebDriver("desktop"));

describe("DebugSectionMenu header on desktop", () => {
  it("shows the section title and a back arrow that opens the hub", async () => {
    const { port, open } = createFakeDebugPort();
    render(
      <I18nWrapper>
        <DebugSectionMenu section="featuresAndFlows" platform="desktop" port={port} />
      </I18nWrapper>,
    );

    const toolList = within(screen.getByTestId("settings-debug-featuresAndFlows"));
    expect(screen.getByText("featuresAndFlows")).toBeVisible();
    expect(toolList.queryByText("featuresAndFlows")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(open).toHaveBeenCalledWith({ kind: "hub" });
  });
});
