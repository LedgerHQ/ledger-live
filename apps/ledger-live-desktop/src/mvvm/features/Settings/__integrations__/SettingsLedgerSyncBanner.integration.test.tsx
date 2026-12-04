import React from "react";
import { Route, Routes } from "react-router";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { DeviceModelInfo } from "@ledgerhq/types-live";
import { track } from "@shared/analytics";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import { SettingsRoute } from "LLD/features/Settings";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import { walletSyncDrawerVisibilitySelector } from "~/renderer/reducers/walletSync";

const ACTIVE_TRUSTCHAIN = {
  rootId: "rootId",
  applicationPath: "applicationPath",
  walletSyncEncryptionKey: "walletSyncEncryptionKey",
};

type LedgerSyncState = Readonly<{ isSyncActive?: boolean; isLedgerSyncEnabled?: boolean }>;

function renderSettings(
  initialRoute: string,
  { isSyncActive = false, isLedgerSyncEnabled = true }: LedgerSyncState = {},
) {
  return render(
    <Routes>
      <Route
        path="/settings/*"
        element={<SettingsRoute legacySettings={<span>Legacy settings</span>} />}
      />
    </Routes>,
    {
      initialRoute,
      initialState: {
        settings: {
          ...SETTINGS_INITIAL_STATE,
          lastSeenDevice: { modelId: DeviceModelId.stax } as DeviceModelInfo,
        },
        trustchain: {
          trustchain: isSyncActive ? ACTIVE_TRUSTCHAIN : null,
          memberCredentials: null,
        },
        ...withFlagOverrides({
          newSettings: { enabled: true },
          lldWalletSync: {
            enabled: isLedgerSyncEnabled,
            params: { environment: "STAGING" as const, watchConfig: {} },
          },
          lldLedgerSyncEntryPoints: {
            enabled: true,
            params: {
              onboarding: true,
              manager: true,
              accounts: true,
              settings: true,
              postOnboarding: true,
              sendFlow: true,
            },
          },
        }),
      },
    },
  );
}

beforeEach(() => jest.mocked(track).mockClear());

describe("Settings Ledger Sync banner", () => {
  it("shows the banner above the General rows while Ledger Sync is not activated", () => {
    renderSettings("/settings/general");

    expect(screen.getByTestId("settings-ledger-sync-banner")).toBeVisible();
    expect(screen.getByText("Your wallet isn't synced")).toBeVisible();
    expect(screen.getByTestId("settings-general")).toBeVisible();
  });

  it("hides the banner once Ledger Sync is activated", () => {
    renderSettings("/settings/general", { isSyncActive: true });

    expect(screen.getByTestId("settings-general")).toBeVisible();
    expect(screen.queryByTestId("settings-ledger-sync-banner")).toBeNull();
  });

  it("hides the banner while lldWalletSync is off", () => {
    renderSettings("/settings/general", { isLedgerSyncEnabled: false });

    expect(screen.getByTestId("settings-general")).toBeVisible();
    expect(screen.queryByTestId("settings-ledger-sync-banner")).toBeNull();
  });

  it("shows the banner on the General page only", () => {
    renderSettings("/settings/security");

    expect(screen.getByTestId("settings-security")).toBeVisible();
    expect(screen.queryByTestId("settings-ledger-sync-banner")).toBeNull();
  });

  it("opens the activation drawer and sends the legacy banner_clicked", async () => {
    const { user, store } = renderSettings("/settings/general");

    await user.click(screen.getByRole("button", { name: "Sync my wallet" }));

    expect(walletSyncDrawerVisibilitySelector(store.getState())).toBe(true);
    expect(track).toHaveBeenCalledWith("banner_clicked", {
      banner: "Ledger Sync Activation",
      page: "Settings",
    });
  });
});
