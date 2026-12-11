import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { DeviceModelInfo } from "@ledgerhq/types-live";
import { track } from "@shared/analytics";
import { renderWithReactQuery, screen, withFlagOverrides } from "@tests/test-renderer";
import SettingsNavigator from "~/components/RootNavigator/SettingsNavigator";
import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";

jest.mock("@react-native-firebase/app", () => ({
  getApp: () => ({ options: { projectId: "ledger-live-staging" } }),
}));

const ACTIVE_TRUSTCHAIN = {
  rootId: KeyRingTreeIdSchema.parse("rootId"),
  applicationPath: "applicationPath",
  walletSyncEncryptionKey: "walletSyncEncryptionKey",
};

type LedgerSyncState = Readonly<{ isSyncActive?: boolean; isLedgerSyncEnabled?: boolean }>;

function renderSettingsHome({ isSyncActive = false, isLedgerSyncEnabled = true }: LedgerSyncState) {
  const flags = {
    newSettings: { enabled: true },
    llmWalletSync: {
      enabled: isLedgerSyncEnabled,
      params: { environment: "STAGING" as const, watchConfig: {} },
    },
    llmLedgerSyncEntryPoints: {
      enabled: true,
      params: { manager: true, accounts: true, settings: true, postOnboarding: true },
    },
  };
  return renderWithReactQuery(<SettingsNavigator />, {
    overrideInitialState: withFlagOverrides(flags, state => ({
      ...state,
      settings: {
        ...state.settings,
        seenDevices: [{ modelId: DeviceModelId.stax } as DeviceModelInfo],
      },
      trustchain: {
        ...state.trustchain,
        trustchain: isSyncActive ? ACTIVE_TRUSTCHAIN : null,
      },
    })),
  });
}

beforeEach(() => jest.clearAllMocks());

describe("Settings home Ledger Sync banner", () => {
  it("shows the banner above the sections while Ledger Sync is not activated", async () => {
    renderSettingsHome({});

    expect(await screen.findByTestId("settings-ledger-sync-banner")).toBeVisible();
    expect(screen.getByText("Your wallet isn't synced")).toBeVisible();
    expect(screen.getByTestId("settings-home-general")).toBeVisible();
  });

  it("hides the banner once Ledger Sync is activated", async () => {
    renderSettingsHome({ isSyncActive: true });

    expect(await screen.findByTestId("settings-home-general")).toBeVisible();
    expect(screen.queryByTestId("settings-ledger-sync-banner")).toBeNull();
  });

  it("hides the banner while llmWalletSync is off", async () => {
    renderSettingsHome({ isLedgerSyncEnabled: false });

    expect(await screen.findByTestId("settings-home-general")).toBeVisible();
    expect(screen.queryByTestId("settings-ledger-sync-banner")).toBeNull();
  });

  it("opens the activation drawer and sends the legacy banner_clicked", async () => {
    const { user } = renderSettingsHome({});

    await user.press(await screen.findByText("Sync my wallet"));

    expect(track).toHaveBeenCalledWith("banner_clicked", {
      banner: "Ledger Sync Activation",
      page: "Settings",
    });
    expect(await screen.findByText("Turn on Ledger Sync for this phone?")).toBeVisible();
  });
});
