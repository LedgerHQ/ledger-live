import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { DEBUG_TEST_IDS } from "../../components/DebugMenu/debugTestIds";
import { resetSessionLayout } from "../../hooks/useSessionLayout";
import { describeDebugHub } from "../../testing/debugMenuScenarios";
import { createFakeDebugPort } from "../../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../../testing/i18nWrapper";
import { createWebDriver } from "../../testing/webDriver";
import { DebugHub } from "./DebugHub";

describeDebugHub(createWebDriver("desktop"));

type LayoutName = "Grid" | "List";

const chooseLayout = (name: LayoutName) => userEvent.click(screen.getByRole("radio", { name }));
const isChosen = (name: LayoutName) =>
  screen.getByRole("radio", { name }).getAttribute("aria-checked") === "true";
const configurationRow = () =>
  screen.queryByTestId(DEBUG_TEST_IDS.node("section", "configuration"));
const configurationTile = () => screen.queryByTestId(DEBUG_TEST_IDS.tile("configuration"));

function renderHub() {
  const { port, open } = createFakeDebugPort();
  const view = render(
    <I18nWrapper>
      <DebugHub platform="desktop" port={port} />
    </I18nWrapper>,
  );
  return { open, unmount: view.unmount };
}

describe("DebugHub layout on desktop", () => {
  beforeEach(resetSessionLayout);

  it("offers List before Grid", () => {
    renderHub();

    expect(screen.getAllByRole("radio").map(radio => radio.textContent)).toEqual(["List", "Grid"]);
  });

  it("starts on the list of rows", () => {
    renderHub();

    expect(isChosen("List")).toBe(true);
    expect(configurationRow()).not.toBeNull();
    expect(configurationTile()).toBeNull();
  });

  it("switches to tiles, and a tile opens its section", async () => {
    const { open } = renderHub();

    await chooseLayout("Grid");
    await userEvent.click(configurationTile() as HTMLElement);

    expect(isChosen("Grid")).toBe(true);
    expect(configurationRow()).toBeNull();
    expect(open).toHaveBeenCalledWith({ kind: "menu", section: "configuration" });
  });

  it("keeps the chosen layout when the hub is opened again", async () => {
    const { unmount } = renderHub();
    await chooseLayout("Grid");
    unmount();

    renderHub();

    expect(isChosen("Grid")).toBe(true);
  });

  it("lists the search results as rows whatever the layout", async () => {
    renderHub();
    await chooseLayout("Grid");

    await userEvent.type(screen.getByTestId(DEBUG_TEST_IDS.search), "theme");

    expect(configurationTile()).toBeNull();
    expect(screen.getByText("Theme toggle")).toBeTruthy();
    expect(isChosen("Grid")).toBe(true);
  });
});
