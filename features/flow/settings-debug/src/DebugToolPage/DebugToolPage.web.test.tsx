import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nWrapper } from "../testing/i18nWrapper";
import { DebugToolPage } from "./DebugToolPage";
import type { DebugToolPageProps } from "./DebugToolPage.types";

function renderToolPage(tool: DebugToolPageProps["tool"] = "lottie", testID?: string) {
  const open = jest.fn();
  render(
    <I18nWrapper>
      <DebugToolPage tool={tool} navigation={{ open }} testID={testID}>
        <span>Animations</span>
      </DebugToolPage>
    </I18nWrapper>,
  );
  return open;
}

describe("DebugToolPage on desktop", () => {
  it("shows the tool under its title", () => {
    renderToolPage();

    const page = within(screen.getByTestId("settings-debug-tool-lottie"));
    expect(page.getByText("lottie")).toBeVisible();
    expect(page.getByText("Animations")).toBeVisible();
  });

  it("opens the category of the tool from the back arrow", async () => {
    const open = renderToolPage("moreConfiguration");

    await userEvent.click(screen.getByLabelText("Back"));

    expect(open).toHaveBeenCalledWith({ kind: "menu", section: "configuration" });
  });

  it("uses the test id the app gives", () => {
    renderToolPage("lottie", "custom");

    expect(screen.getByTestId("custom")).toBeVisible();
  });
});
