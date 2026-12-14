import React from "react";
import { render, screen, within } from "tests/testSetup";
import SectionExperimental from "..";

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual<object>("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => ({ setProvider: jest.fn() }),
}));

const getRowSwitch = (title: string) => {
  const row = screen.getByText(title).parentElement?.parentElement;
  if (!row) throw new Error(`no settings row titled ${title}`);
  return within(row).getByRole("checkbox", { hidden: true });
};

describe("SectionExperimental", () => {
  it("does not show the clear cache banner before any change", () => {
    render(<SectionExperimental />);

    expect(screen.queryByTestId("clear-cache-banner")).not.toBeInTheDocument();
  });

  it("shows the clear cache banner as soon as a setting that needs it changes", async () => {
    const { user, store } = render(<SectionExperimental />);

    await user.click(getRowSwitch("Custom gap limit"));

    expect(screen.getByTestId("clear-cache-banner")).toBeVisible();
    expect(store.getState().settings.showClearCacheBanner).toBe(true);
  });

  it("does not show the clear cache banner when a setting that does not need it changes", async () => {
    const { user, store } = render(<SectionExperimental />);

    await user.click(getRowSwitch("Developer mode"));

    expect(screen.queryByTestId("clear-cache-banner")).not.toBeInTheDocument();
    expect(store.getState().settings.showClearCacheBanner).toBe(false);
  });
});
