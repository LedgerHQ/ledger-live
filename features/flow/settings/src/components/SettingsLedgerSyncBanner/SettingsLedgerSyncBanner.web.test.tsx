import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nWrapper } from "../../__tests__/i18nWrapper";
import { SettingsLedgerSyncBanner } from "./SettingsLedgerSyncBanner";

describe("SettingsLedgerSyncBanner (web)", () => {
  it("shows the Ledger Sync wording and calls onPress from its button", async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    render(<SettingsLedgerSyncBanner onPress={onPress} testID="banner" />, {
      wrapper: I18nWrapper,
    });

    expect(screen.getByTestId("banner")).toBeVisible();
    expect(screen.getByText("Your wallet isn't synced")).toBeVisible();
    expect(screen.getByText("Keep your portfolio up to date")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Sync my wallet" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
