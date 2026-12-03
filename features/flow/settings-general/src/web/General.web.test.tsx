import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import { makeSettingsWrapper } from "../__tests__/settingsWrapper";
import { createFakeGeneralPort } from "../__tests__/fakeGeneralPort";
import { General } from "./General";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));
jest.mock("@shared/analytics-react", () => ({ TrackScreen: jest.fn(() => null) }));

beforeEach(() => {
  jest.mocked(track).mockClear();
  jest.mocked(TrackScreen).mockClear();
});

function renderSection(...args: Parameters<typeof createFakeGeneralPort>) {
  const fake = createFakeGeneralPort(...args);
  render(<General testID="settings-general" />, { wrapper: makeSettingsWrapper(fake.port) });
  return fake;
}

describe("General", () => {
  it("tracks the General page", () => {
    renderSection();

    expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
      { category: "Settings", name: "General" },
      undefined,
    );
  });

  it("shows the five General rows", () => {
    renderSection();

    for (const title of ["Wallet sync", "Theme", "Language", "Region", "Currency"]) {
      expect(screen.getByText(title)).toBeVisible();
    }
  });

  it("opens Ledger Sync, and sends button_clicked", async () => {
    const user = userEvent.setup();
    const { ledgerSyncOpenings } = renderSection();

    await user.click(screen.getByRole("button", { name: "Sync" }));

    expect(ledgerSyncOpenings.count).toBe(1);
    expect(jest.mocked(track).mock.calls).toEqual([
      ["button_clicked", { button: "ledger sync", page: "Page Settings General" }],
    ]);
  });

  it("shows the stored region in the Region select, checked in its options", () => {
    renderSection({ region: "en-US" });
    const regionRow = screen.getByTestId("settings-general-region");

    expect(within(regionRow).getByLabelText("Region")).toHaveTextContent("United States (English)");
    expect(
      within(regionRow).getByRole("option", { name: "United States (English)" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(within(regionRow).getByRole("option", { name: "France (French)" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });

  it("picks a region in the Region select, and sends setting_changed", async () => {
    const user = userEvent.setup();
    const { updates } = renderSection({ region: "en-US" });

    await user.click(
      within(screen.getByTestId("settings-general-region")).getByRole("option", {
        name: "France (French)",
      }),
    );

    expect(updates).toEqual([{ key: "region", value: "fr-FR" }]);
    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "setting_changed",
        {
          setting: "region",
          value: "fr-FR",
          previousValue: "en-US",
          page: "Page Settings General",
        },
      ],
    ]);
  });

  it("sends no setting_changed when the current region is picked again", async () => {
    const user = userEvent.setup();
    const { updates } = renderSection({ region: "en-US" });

    await user.click(
      within(screen.getByTestId("settings-general-region")).getByRole("option", {
        name: "United States (English)",
      }),
    );

    expect(updates).toEqual([{ key: "region", value: "en-US" }]);
    expect(track).not.toHaveBeenCalled();
  });

  it("shows the fallback region of a sanctioned region, which is not an option", () => {
    renderSection({ region: "be-BY" });
    const regionRow = screen.getByTestId("settings-general-region");

    expect(within(regionRow).getByLabelText("Region")).toHaveTextContent("United States (English)");
    expect(
      within(regionRow).queryByRole("option", { name: "Belarus (Belarusian)" }),
    ).not.toBeInTheDocument();
  });
});
