import React from "react";
import { AccountIdSchema, accountsSlice, legacyAccountsSynced } from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { openReceiveAddressDialog } from "@features/flow-receive/state";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import type { Account } from "@ledgerhq/types-live";
import {
  getCryptoAssetsStore,
  setCryptoAssetsStore,
} from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { getEnv, setEnv } from "@shared/env";
import { setOperationSink } from "@shared/observability-operations";
import { HttpResponse, http, server } from "tests/server";
import { act, render, screen, waitFor } from "tests/testSetup";
import { useLLDCoinFamily } from "~/renderer/families";
import ReceiveAddressDialog from "../screens/ReceiveAddress";

jest.mock("~/renderer/families", () => ({
  ...jest.requireActual("~/renderer/families"),
  useLLDCoinFamily: jest.fn(() => ({})),
}));
jest.mock("@ledgerhq/live-common/notifications/ServiceStatusProvider/index", () => ({
  useFilteredServiceStatus: () => ({ incidents: [] }),
}));
jest.mock("@ledgerhq/ledger-wallet-framework/sanction/index", () => ({
  isAddressSanctioned: async () => false,
}));
jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual<typeof import("@ledgerhq/live-dmk-desktop")>("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => ({}),
  connectDevice: () => jest.requireActual<typeof import("rxjs")>("rxjs").NEVER,
}));

const originalMockEnv = getEnv("MOCK");
const originalAssetsStore = getCryptoAssetsStore();

const USDC_ASA_ID = "algorand/asa/31566704";
const USDC_ASA_UNITS = [{ code: "USDC", name: "USDC", magnitude: 6 }];
const USDC_ASA = {
  type: "TokenCurrency",
  id: USDC_ASA_ID,
  contractAddress: "31566704",
  parentCurrencyId: "algorand",
  tokenType: "asa",
  name: "USDC",
  ticker: "USDC",
  units: USDC_ASA_UNITS,
} as TokenCurrency;

const SOURCE = "Account Page";
const ATTRIBUTES = { currency_id: "ethereum", network_id: "ethereum", source: SOURCE };

let seed = 0;
// A new account each time: the full sync skips an account it synced less than 30 s ago.
function receiveAccount(
  currencyId = "ethereum",
  extra: Partial<Account> = {},
  assetId = currencyId,
) {
  seed += 1;
  const account: Account = {
    ...genAccount(`receive-operations-${seed}`, { currency: getCryptoCurrencyById(currencyId) }),
    ...extra,
  };
  const descriptor = fromLegacyAccount(account);
  const accountUUID = computeAccountUUID(descriptor);
  const target = { accountUUID, assetId: CryptoOrTokenCurrencyIdSchema.parse(assetId) };
  return { account, descriptor, accountUUID, target };
}

type ReceiveAccount = ReturnType<typeof receiveAccount>;

const toEntry = ({ account, descriptor, accountUUID }: ReceiveAccount) => ({
  accountUUID,
  descriptor,
  legacyId: AccountIdSchema.parse(account.id),
});

const sink = { isRecording: () => true, start: jest.fn(), succeed: jest.fn(), fail: jest.fn() };

const renderDialog = (opened: ReceiveAccount, ...others: ReceiveAccount[]) =>
  render(<ReceiveAddressDialog />, {
    initialState: {
      accounts: [opened, ...others].map(({ account }) => account),
      accountEntries: accountsSlice.reducer(
        undefined,
        legacyAccountsSynced([opened, ...others].map(toEntry)),
      ),
      receiveAddressDialog: { target: { ...opened.target, source: SOURCE } },
      receiveVerifyHint: { hasSeenReceiveVerifyHint: true },
    },
    userEventOptions: { advanceTimers: jest.advanceTimersByTime },
  });

type User = ReturnType<typeof renderDialog>["user"];
const clickClose = (user: User) => user.click(screen.getByRole("button", { name: /close/i }));
const pressEscape = (user: User) => user.keyboard("{Escape}");

describe("Receive RUM operations", () => {
  beforeAll(() => setEnv("MOCK", "1"));
  afterAll(() => setEnv("MOCK", originalMockEnv));

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    setOperationSink(sink);
  });

  afterEach(() => {
    setOperationSink(null);
    setCryptoAssetsStore(originalAssetsStore);
    jest.useRealTimers();
  });

  it("should succeed once the address is shown, with the page the user opened it from", async () => {
    const opened = receiveAccount();
    renderDialog(opened);

    await waitFor(() =>
      expect(sink.succeed).toHaveBeenCalledWith("receive_address", undefined, {
        ...ATTRIBUTES,
        attempt: 1,
      }),
    );
    expect(
      screen.getByText(opened.account.freshAddress.slice(0, 6), { exact: false }),
    ).toBeVisible();
    expect(sink.fail).not.toHaveBeenCalled();
  });

  it.each([
    { way: "the close button", leave: clickClose },
    { way: "Escape", leave: pressEscape },
  ])("should be abandoned when the user leaves while loading with $way", async ({ leave }) => {
    const { user, store } = renderDialog(receiveAccount());
    await screen.findByTestId("receive-address");

    await leave(user);

    expect(store.getState().receiveAddressDialog.target).toBeNull();
    expect(sink.succeed).not.toHaveBeenCalled();
    expect(sink.fail).toHaveBeenCalledWith(
      "receive_address",
      undefined,
      "ABANDONED",
      expect.objectContaining({ ...ATTRIBUTES, trigger: "unmount" }),
    );
  });

  it("should succeed as soon as the gate shows, and send nothing more when the dialog hands off", async () => {
    const receiveGateAction = jest.fn();
    jest.mocked(useLLDCoinFamily).mockReturnValue({ receiveGateAction });
    server.use(
      http.get("*/v1/tokens", () =>
        HttpResponse.json([
          {
            id: USDC_ASA_ID,
            contract_address: "31566704",
            name: "USDC",
            ticker: "USDC",
            units: USDC_ASA_UNITS,
            standard: "asa",
            decimals: 6,
            delisted: false,
          },
        ]),
      ),
    );
    setCryptoAssetsStore({
      findTokenById: async id => (id === USDC_ASA_ID ? USDC_ASA : undefined),
      findTokenByAddressInCurrency: async () => undefined,
      getTokensSyncHash: async () => "",
    });
    const algorand = receiveAccount("algorand", { subAccounts: [] }, USDC_ASA_ID);
    const { user, store } = renderDialog(algorand);
    const gateAction = await screen.findByRole("button", { name: "Add USDC" });

    expect(sink.succeed).toHaveBeenCalledWith(
      "receive_address",
      undefined,
      expect.objectContaining({ outcome: "activation_required" }),
    );
    await user.click(gateAction);

    expect(receiveGateAction).toHaveBeenCalledWith(
      expect.objectContaining({ account: expect.objectContaining({ id: algorand.account.id }) }),
    );
    expect(store.getState().receiveAddressDialog.target).toBeNull();
    expect(sink.succeed).toHaveBeenCalledTimes(1);
    expect(sink.fail).not.toHaveBeenCalled();
  });

  it("should abandon the previous target's operation, then start and succeed one for the new target", async () => {
    const opened = receiveAccount();
    const other = receiveAccount();
    const { store } = renderDialog(opened, other);
    await screen.findByTestId("receive-address");

    act(() => {
      store.dispatch(openReceiveAddressDialog(other.target));
    });

    await waitFor(() => expect(sink.succeed).toHaveBeenCalledTimes(1));
    expect(sink.fail).toHaveBeenCalledTimes(1);
    expect(sink.fail).toHaveBeenCalledWith(
      "receive_address",
      undefined,
      "ABANDONED",
      expect.objectContaining({ ...ATTRIBUTES, trigger: "unmount" }),
    );
    expect(sink.start).toHaveBeenCalledTimes(2);
    expect(sink.fail.mock.invocationCallOrder[0]).toBeLessThan(
      sink.start.mock.invocationCallOrder[1],
    );
    expect(sink.succeed).toHaveBeenCalledWith("receive_address", undefined, {
      currency_id: "ethereum",
      network_id: "ethereum",
      attempt: 1,
    });
  });

  it("should abandon the device verification the user leaves, and keep the shown address a success", async () => {
    const opened = receiveAccount();
    const { user, store } = renderDialog(opened);
    await waitFor(() => expect(sink.succeed).toHaveBeenCalledTimes(1));

    await user.click(await screen.findByRole("button", { name: "Verify" }));
    await waitFor(() => expect(screen.getByTestId("device-intent-executor-dialog")).toBeVisible());
    await clickClose(user);

    await waitFor(() =>
      expect(sink.fail).toHaveBeenCalledWith(
        "receive_verify_address",
        undefined,
        "ABANDONED",
        ATTRIBUTES,
      ),
    );
    expect(sink.fail).toHaveBeenCalledTimes(1);
    expect(store.getState().receiveAddressDialog.target).toEqual({
      ...opened.target,
      source: SOURCE,
    });
  });
});
