import React from "react";
import { render, act, fireEvent, screen, withFlagOverrides } from "@tests/test-renderer";
import { TestButtonPage } from "./shared";
import {
  mockBtcCryptoCurrency,
  mockEthCryptoCurrency,
} from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { ModularDrawerLocation } from "../../ModularDrawer";

describe("AddAccount", () => {
  /**====== Import with WS test =======*/
  it("Should open select add account method drawer with WS feature flag and navigate to import with wallet sync", async () => {
    const { user } = render(<TestButtonPage />, {
      overrideInitialState: withFlagOverrides(
        {
          llmWalletSync: {
            enabled: true,
            params: {
              environment: "STAGING",
              watchConfig: {
                pollingInterval: 10000,
                initialTimeout: 5000,
                userIntentDebounce: 1000,
              },
            },
          },
        },
        state => ({
          ...state,
          settings: {
            ...state.settings,
            readOnlyModeEnabled: false,
          },
        }),
      ),
    });

    const addAssetButton = await screen.findByText(/Add asset/i);
    // Check if the add asset button is visible
    expect(addAssetButton).toBeVisible();
    // Open drawer
    await user.press(addAssetButton);
    // Wait for the drawer to open
    expect(await screen.findByText(/add another account/i)).toBeVisible();
    expect(await screen.findByText(/Use your Ledger device/i)).toBeVisible();
    await act(async () => {
      fireEvent.press(await screen.findByText(/Use Ledger Sync/i));
    });
    expect(await screen.findByText(/choose your sync method/i)).toBeVisible();
    expect(await screen.findByText(/Scan QR code/i)).toBeVisible();
  });

  /**====== use ModularDrawer Test =======*/
  it("Should skip the method selection and open ModularDrawer when Ledger device is the only method", async () => {
    const { user } = render(<TestButtonPage />, {
      overrideInitialState: withFlagOverrides(
        {
          llmWalletSync: { enabled: false },
          llmModularDrawer: {
            enabled: true,
            params: {
              [ModularDrawerLocation.ADD_ACCOUNT]: true,
            },
          },
        },
        state => ({
          ...state,
          settings: {
            ...state.settings,
            readOnlyModeEnabled: false,
          },
          modularDrawer: {
            ...state.modularDrawer,
            isOpen: false,
            preselectedCurrencies: [mockEthCryptoCurrency.id, mockBtcCryptoCurrency.id],
          },
        }),
      ),
    });

    const addAssetButton = await screen.findByText(/add asset/i);
    // Check if the add asset button is visible
    expect(addAssetButton).toBeVisible();
    // Open drawer
    await user.press(addAssetButton);
    expect(await screen.findByText(/Bitcoin/i)).toBeVisible();
    expect(screen.queryByText(/add another account/i)).toBeNull();
    expect(screen.queryByText(/Use your Ledger device/i)).toBeNull();
  });
});
