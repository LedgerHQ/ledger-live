import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { I18nWrapper } from "../../__tests__/i18nWrapper";
import { SettingsLedgerSyncBanner } from "./SettingsLedgerSyncBanner";

describe("SettingsLedgerSyncBanner (native)", () => {
  it("shows the Ledger Sync wording and asks to activate Ledger Sync from its button", async () => {
    const user = userEvent.setup();
    const onActivateLedgerSync = jest.fn();
    render(
      <SettingsLedgerSyncBanner onActivateLedgerSync={onActivateLedgerSync} testID="banner" />,
      {
        wrapper: I18nWrapper,
      },
    );

    expect(screen.getByTestId("banner")).toBeVisible();
    expect(screen.getByText("Your wallet isn't synced")).toBeVisible();
    expect(screen.getByText("Keep your portfolio up to date")).toBeVisible();

    await user.press(screen.getByText("Sync my wallet"));

    expect(onActivateLedgerSync).toHaveBeenCalledTimes(1);
  });
});
