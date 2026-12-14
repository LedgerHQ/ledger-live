import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { describeDebugSectionMenu } from "../../testing/debugMenuScenarios";
import {
  createFakeDebugPort,
  createFakeSettingsDebugPort,
} from "../../testing/fakeSettingsDebugPort";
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

function renderConfiguration() {
  const settings = createFakeSettingsDebugPort({ extendedAccountSearch: false });
  render(
    <I18nWrapper>
      <DebugSectionMenu
        section="configuration"
        platform="desktop"
        port={{ navigation: { open: jest.fn() }, settings }}
      />
    </I18nWrapper>,
  );
  return settings;
}

describe("DebugSectionMenu Configuration rows on desktop", () => {
  it("shows the extended account search switch when the app provides it", () => {
    renderConfiguration();

    expect(screen.getByTestId("settings-debug-extended-account-search-toggle")).toBeVisible();
  });

  it("steps the My Ledger provider up", async () => {
    const { setValue } = renderConfiguration();

    await userEvent.click(screen.getByTestId("settings-debug-force-provider-increment"));

    expect(setValue).toHaveBeenCalledWith({ key: "forceProvider", value: 2 });
  });
});
