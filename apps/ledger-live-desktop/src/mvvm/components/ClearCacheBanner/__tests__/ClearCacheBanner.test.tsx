import React from "react";
import { render, screen } from "tests/testSetup";
import { INITIAL_STATE } from "~/renderer/reducers/settings";
import { useSoftReset } from "~/renderer/reset";
import { ClearCacheBanner } from "..";

jest.mock("~/renderer/reset", () => ({
  ...jest.requireActual<object>("~/renderer/reset"),
  useSoftReset: jest.fn(),
}));

const softReset = jest.fn();

const renderBanner = (showClearCacheBanner: boolean) =>
  render(<ClearCacheBanner />, {
    initialState: { settings: { ...INITIAL_STATE, showClearCacheBanner } },
  });

describe("ClearCacheBanner", () => {
  beforeEach(() => {
    softReset.mockReset().mockResolvedValue(undefined);
    jest.mocked(useSoftReset).mockReturnValue(softReset);
  });

  it("renders nothing when no cache clear is needed", () => {
    renderBanner(false);

    expect(screen.queryByTestId("clear-cache-banner")).not.toBeInTheDocument();
  });

  it("shows the title, the description and the action when a cache clear is needed", () => {
    renderBanner(true);

    expect(screen.getByText("Clear the cache to apply your changes")).toBeVisible();
    expect(
      screen.getByText(
        "You changed experimental settings. Clearing the cache reloads your accounts, which can take a moment.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear cache" })).toBeEnabled();
  });

  it("clears the cache and disables the action when the user presses it", async () => {
    const { user } = renderBanner(true);

    await user.click(screen.getByRole("button", { name: "Clear cache" }));

    expect(softReset).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("clear-cache-banner-cta")).toBeDisabled();
  });
});
