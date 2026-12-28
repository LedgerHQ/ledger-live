import React from "react";
import { Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { render, screen, waitFor } from "@tests/test-renderer";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { NavigatorName, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import { component as ActivationFlowNavigator } from "../index";

jest.mock(
  "@ledgerhq/live-common/hw/actions/app",
  () => require("../../../aleo/__mocks__/deviceConnection.mock").hwActionsAppModule,
);
jest.mock(
  "@ledgerhq/live-common/hw/index",
  () => require("../../../aleo/__mocks__/deviceConnection.mock").hwIndexModule,
);
jest.mock(
  "~/hooks/useIsDeviceLockedPolling/useIsDeviceLockedPolling",
  () => require("../../../aleo/__mocks__/deviceConnection.mock").deviceLockedPollingModule,
);

const mockGetFullViewingKey = jest.fn();
const mockDeriveShieldedAddress = jest.fn();
jest.mock("@ledgerhq/live-common/bridge/index", () => ({
  getAccountBridge: jest.fn(async () => ({
    getFullViewingKey: mockGetFullViewingKey,
    deriveShieldedAddress: mockDeriveShieldedAddress,
    findBlockHeightAtDate: jest.fn(async () => 3_100_000),
  })),
}));

jest.mock("~/datadog", () => ({
  isDatadogEnabled: false,
  initializeDatadogProvider: jest.fn(),
  customErrorEventMapper: jest.fn(),
  customActionEventMapper: jest.fn(),
  customLogEventMapper: jest.fn(),
  viewNamePredicate: jest.fn(),
  broadcastLogger: jest.fn(),
}));

jest.setTimeout(30_000);

const UFVK = "uview1testkeyonly";
const SHIELDED_ADDRESS = "u1testaddress";

const account: Account = {
  ...genAccount("zcash-activation", { currency: getCryptoCurrencyById("zcash") }),
  index: 0,
};

const Stack = createNativeStackNavigator();

const Home = () => <Text>account screen</Text>;

function Harness() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={Home} />
      <Stack.Screen name={NavigatorName.ZcashActivationFlow} component={ActivationFlowNavigator} />
    </Stack.Navigator>
  );
}

function renderFlowAt(name: ScreenName) {
  return render(<Harness />, {
    navigationInitialState: {
      index: 1,
      routes: [
        { name: "Home" },
        {
          name: NavigatorName.ZcashActivationFlow,
          state: { index: 0, routes: [{ name, params: { accountId: account.id } }] },
        },
      ],
    },
    overrideInitialState: (state: State) => ({
      ...state,
      accounts: { ...state.accounts, active: [account] },
    }),
  });
}

const privateInfoOf = (store: { getState: () => State }) =>
  (store.getState().accounts.active[0] as { privateInfo?: Record<string, unknown> }).privateInfo;

describe("Zcash activation flow on the real navigator", () => {
  beforeEach(() => {
    mockGetFullViewingKey.mockReset().mockResolvedValue({ viewKey: UFVK });
    mockDeriveShieldedAddress.mockReset().mockResolvedValue(SHIELDED_ADDRESS);
  });

  it.each([
    ["birthday", ScreenName.ZcashActivationBirthday, "zcash-birthday-continue"],
    ["key", ScreenName.ZcashActivationUfvk, "zcash-ufvk-continue"],
    ["device", ScreenName.ZcashActivationDevice, undefined],
  ])("closing at the %s step leaves the account unchanged", async (_step, name, readyTestId) => {
    const { user, store } = renderFlowAt(name);
    if (readyTestId) expect(await screen.findByTestId(readyTestId)).toBeVisible();

    // Native stack renders the header twice in tests, so the close button appears twice.
    const [closeButton] = await screen.findAllByTestId("NavigationHeaderCloseButton");
    await user.press(closeButton);

    expect(await screen.findByText("account screen")).toBeVisible();
    expect(privateInfoOf(store)).toBeUndefined();
    expect(mockGetFullViewingKey).not.toHaveBeenCalled();
  });

  it("offers no close button on the confirmation step", async () => {
    renderFlowAt(ScreenName.ZcashActivationConfirmation);

    expect(await screen.findByTestId("zcash-confirmation-later")).toBeVisible();
    expect(screen.queryByTestId("NavigationHeaderCloseButton")).toBeNull();
  });

  it("walks every step and saves the key only when the user picks Later", async () => {
    const { user, store } = renderFlowAt(ScreenName.ZcashActivationBirthday);

    await waitFor(() => expect(screen.getByTestId("zcash-birthday-height")).toBeVisible());
    await user.press(screen.getByTestId("zcash-birthday-continue"));
    await user.press(await screen.findByTestId("zcash-ufvk-continue"));

    await user.press(await screen.findByText("Ledger Stax"));

    const later = await screen.findByTestId("zcash-confirmation-later");
    expect(privateInfoOf(store)).toBeUndefined();
    expect(screen.queryByText(UFVK)).toBeNull();

    await user.press(later);

    await waitFor(() =>
      expect(privateInfoOf(store)).toMatchObject({
        ufvk: UFVK,
        shieldedAddress: SHIELDED_ADDRESS,
        syncState: "stopped",
        lastSyncError: null,
      }),
    );
    expect(mockGetFullViewingKey).toHaveBeenCalledTimes(1);
  });

  it("saves the account as ready when the user starts the sync now", async () => {
    const { user, store } = renderFlowAt(ScreenName.ZcashActivationBirthday);

    await user.press(await screen.findByTestId("zcash-birthday-continue"));
    await user.press(await screen.findByTestId("zcash-ufvk-continue"));
    await user.press(await screen.findByText("Ledger Stax"));
    await user.press(await screen.findByTestId("zcash-confirmation-start-sync"));

    await waitFor(() => expect(privateInfoOf(store)).toMatchObject({ syncState: "ready" }));
  });

  it("blocks Continue and shows the error for a date before the activation date", async () => {
    const { user } = renderFlowAt(ScreenName.ZcashActivationBirthday);

    const input = await screen.findByTestId("zcash-birthday-input");
    await user.clear(input);
    await user.type(input, "2020-01-01");

    expect(await screen.findByTestId("zcash-birthday-error")).toBeVisible();
    expect(screen.getByTestId("zcash-birthday-continue")).toBeDisabled();
  });

  it("shows the cost notice when syncing from zero, and none for today", async () => {
    const { user } = renderFlowAt(ScreenName.ZcashActivationBirthday);

    await screen.findByTestId("zcash-birthday-continue");
    expect(screen.queryByTestId("zcash-birthday-cost-notice")).toBeNull();

    await user.press(screen.getByTestId("zcash-sync-from-zero-switch"));

    expect(await screen.findByTestId("zcash-birthday-cost-notice")).toBeVisible();
  });

  it("shows a refused export with Retry, and Retry asks the device again", async () => {
    mockGetFullViewingKey.mockRejectedValueOnce(
      Object.assign(new Error("refused"), { name: "UserRefusedOnDevice" }),
    );
    const { user, store } = renderFlowAt(ScreenName.ZcashActivationDevice);

    await user.press(await screen.findByText("Ledger Stax"));
    await user.press(await screen.findByTestId("zcash-device-retry"));
    await user.press(await screen.findByText("Ledger Stax"));

    expect(await screen.findByTestId("zcash-confirmation-later")).toBeVisible();
    expect(mockGetFullViewingKey).toHaveBeenCalledTimes(2);
    expect(privateInfoOf(store)).toBeUndefined();
  });
});
