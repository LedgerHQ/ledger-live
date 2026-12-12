import React from "react";
import { screen } from "@testing-library/react-native";
import { render, withFlagOverrides } from "@tests/test-renderer";
import { WalletSyncSettingsNavigator } from "./shared";
import { http, HttpResponse } from "msw";
import { server } from "@tests/server";
import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";

jest.mock("../hooks/useLedgerSyncStatus", () => ({
  useLedgerSyncStatus: () => ({
    error: new Error(),
    isError: true,
  }),
}));

describe("WalletSyncStatus", () => {
  it("Should display warning banner when LedgerSync is down", async () => {
    const { user } = render(<WalletSyncSettingsNavigator />, {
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
          trustchain: {
            ...state.trustchain,
            trustchain: {
              rootId: KeyRingTreeIdSchema.parse("rootId"),
              applicationPath: "applicationPath",
              walletSyncEncryptionKey: "walletSyncEncryptionKey",
            },
          },
        }),
      ),
    });

    server.use(
      http.get("https://trustchain-backend.api.ledger-test.com/v1/challenge", () => {
        return HttpResponse.error();
      }),
    );

    // Check if the ledger sync row is visible
    expect(await screen.findByText(/ledger sync/i)).toBeVisible();

    // On Press the ledger sync row
    await user.press(await screen.findByText(/ledger sync/i));

    // Check if the activation screen is visible
    expect(await screen.findByText(/Ledger Sync is temporarily unavailable/i)).toBeVisible();
  });
});
