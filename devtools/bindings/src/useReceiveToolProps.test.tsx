import React, { type PropsWithChildren } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { convertApiToken, cryptoAssetsApi } from "@domain/api-currency-token";
import {
  AccountIdSchema,
  accountsSlice,
  legacyAccountsSynced,
  remoteAccountsAdded,
} from "@domain/entity-account";
import { accountBalancesSlice } from "@domain/entity-account-balance";
import { mockAccountAssetBalance } from "@domain/entity-account-balance/schema.mock";
import { accountNamesSlice, setAccountName } from "@domain/entity-account-name";
import {
  mockAddressAccountDescriptor,
  mockUtxoAccountDescriptor,
} from "@domain/entity-account-descriptor/schema.mock";
import featureFlagsReducer, { createFeatureFlagsMiddleware } from "@shared/feature-flags";
import { receiveVerifyHintSlice } from "@features/flow-receive/state";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { useReceiveToolProps, type ReceiveToolTrigger } from "./useReceiveToolProps";

const ethereum = mockAddressAccountDescriptor();
const bitcoin = mockUtxoAccountDescriptor();
const ethereumUUID = computeAccountUUID(ethereum);
const bitcoinUUID = computeAccountUUID(bitcoin);
const USDT = "ethereum/erc20/usd-tether";
const USDC = "ethereum/erc20/usd__coin";
const tether = convertApiToken({
  id: USDT,
  contractAddress: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
  name: "Tether USD",
  ticker: "USDT",
  units: [{ name: "Tether USD", code: "USDT", magnitude: 6 }],
  standard: "erc20",
});

const USDC_ADDRESS = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";
const usdCoin = convertApiToken({
  id: USDC,
  contractAddress: USDC_ADDRESS,
  name: "USD Coin",
  ticker: "USDC",
  units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
  standard: "erc20",
});

function buildStore() {
  const store = configureStore({
    reducer: {
      featureFlags: featureFlagsReducer,
      receiveVerifyHint: receiveVerifyHintSlice.reducer,
      accountEntries: accountsSlice.reducer,
      accountBalances: accountBalancesSlice.reducer,
      wallet: combineReducers({ accountNames: accountNamesSlice.reducer }),
      [cryptoAssetsApi.reducerPath]: cryptoAssetsApi.reducer,
    },
    preloadedState: {
      accountBalances: {
        [ethereumUUID]: [
          mockAccountAssetBalance({ assetId: "ethereum" }),
          mockAccountAssetBalance({ assetId: USDT }),
          mockAccountAssetBalance({ assetId: USDC }),
        ],
      },
    },
    middleware: gdm =>
      gdm({ serializableCheck: false }).concat(
        cryptoAssetsApi.middleware,
        createFeatureFlagsMiddleware({ resolutionConfig: {} }),
      ),
  });
  store.dispatch(
    legacyAccountsSynced([
      { accountUUID: ethereumUUID, descriptor: ethereum, legacyId: AccountIdSchema.parse("eth") },
    ]),
  );
  store.dispatch(remoteAccountsAdded([{ accountUUID: bitcoinUUID, descriptor: bitcoin }]));
  store.dispatch(setAccountName({ accountId: "eth", name: "Savings" }));
  return store;
}

function mockTrigger(): ReceiveToolTrigger {
  return { onReceive: jest.fn(), onPickAsset: jest.fn(), onOpenDeeplink: jest.fn() };
}

function renderTool(trigger: ReceiveToolTrigger = mockTrigger()) {
  const store = buildStore();
  const wrapper = ({ children }: PropsWithChildren) => (
    <Provider store={store}>{children}</Provider>
  );
  const { result, rerender } = renderHook(
    ({ hostTrigger }: { hostTrigger: ReceiveToolTrigger }) => useReceiveToolProps(hostTrigger),
    { wrapper, initialProps: { hostTrigger: trigger } },
  );
  return { store, result, rerender };
}

describe("useReceiveToolProps", () => {
  it("reads the flag off with no excluded currency by default", () => {
    const { result } = renderTool();

    expect(result.current.flag.enabled).toBe(false);
    expect(result.current.flag.excludedCurrencyIds).toEqual([]);
  });

  it("turns the flag on and keeps the excluded currency ids", () => {
    const { store, result } = renderTool();

    act(() => result.current.flag.setExcludedCurrencyIds(["tron"]));
    act(() => result.current.flag.setEnabled(true));

    expect(store.getState().featureFlags.overrides.newReceiveFlow).toEqual({
      enabled: true,
      params: { excludedCurrencyIds: ["tron"] },
    });
    expect(result.current.flag).toMatchObject({ enabled: true, excludedCurrencyIds: ["tron"] });
  });

  it("lists each account by its name, or its coin name when it has none", () => {
    const { result } = renderTool();

    const coinRows = result.current.trigger.assets.filter(asset => !asset.networkId);
    expect(coinRows).toEqual([
      {
        id: `${ethereumUUID}:ethereum`,
        accountUUID: ethereumUUID,
        assetId: "ethereum",
        label: "Savings",
        ticker: "ETH",
        currencyId: "ethereum",
        network: "Ethereum",
      },
      {
        id: `${bitcoinUUID}:bitcoin`,
        accountUUID: bitcoinUUID,
        assetId: "bitcoin",
        label: "Bitcoin",
        ticker: "BTC",
        currencyId: "bitcoin",
        network: "Bitcoin",
      },
    ]);
  });

  it("lists each token of an account's balances, by its CAL name once CAL resolved it", async () => {
    const { store, result } = renderTool();

    act(() => {
      store.dispatch(cryptoAssetsApi.util.upsertQueryData("findTokenById", { id: USDT }, tether));
    });

    const tokenRows = () => result.current.trigger.assets.filter(asset => asset.networkId);
    await waitFor(() => expect(tokenRows()[0]?.label).toBe("Tether USD · Savings"));
    expect(tokenRows()).toEqual([
      {
        id: `${ethereumUUID}:${USDT}`,
        accountUUID: ethereumUUID,
        assetId: USDT,
        label: "Tether USD · Savings",
        ticker: "USDT",
        currencyId: USDT,
        network: "Ethereum",
        networkId: "ethereum",
      },
      {
        id: `${ethereumUUID}:${USDC}`,
        accountUUID: ethereumUUID,
        assetId: USDC,
        label: `${USDC} · Savings`,
        ticker: USDC,
        currencyId: USDC,
        network: "Ethereum",
        networkId: "ethereum",
      },
    ]);
  });

  it("names a token CAL resolved by its address", async () => {
    const { store, result } = renderTool();

    act(() => {
      store.dispatch(
        cryptoAssetsApi.util.upsertQueryData(
          "findTokenByAddressInCurrency",
          { contract_address: USDC_ADDRESS, network: "ethereum" },
          usdCoin,
        ),
      );
    });

    await waitFor(() =>
      expect(result.current.trigger.assets).toContainEqual(
        expect.objectContaining({ assetId: USDC, label: "USD Coin · Savings", ticker: "USDC" }),
      ),
    );
  });

  it.each([
    [
      "throws",
      () => {
        throw new Error("no handler");
      },
    ],
    ["rejects", () => Promise.reject(new Error("no handler"))],
  ])("warns instead of failing when the host's deeplink opener %s", async (_, onOpenDeeplink) => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    const { result } = renderTool({ ...mockTrigger(), onOpenDeeplink });

    expect(() => result.current.trigger.onOpenDeeplink("ledgerwallet://receive")).not.toThrow();
    await waitFor(() => expect(warn).toHaveBeenCalledTimes(1));
    warn.mockRestore();
  });

  it("calls the host's latest openers through a stable trigger", () => {
    const first = mockTrigger();
    const latest = mockTrigger();
    const { result, rerender } = renderTool(first);
    const { trigger } = result.current;

    rerender({ hostTrigger: latest });
    result.current.trigger.onReceive({ accountUUID: ethereumUUID, assetId: USDT });
    result.current.trigger.onPickAsset();
    result.current.trigger.onOpenDeeplink("ledgerwallet://receive");

    expect(result.current.trigger).toBe(trigger);
    expect(first.onReceive).not.toHaveBeenCalled();
    expect(latest.onReceive).toHaveBeenCalledWith({ accountUUID: ethereumUUID, assetId: USDT });
    expect(latest.onPickAsset).toHaveBeenCalledTimes(1);
    expect(latest.onOpenDeeplink).toHaveBeenCalledWith("ledgerwallet://receive");
  });

  it("reads the verify hint as not seen, then marks it as seen and shows it again", () => {
    const { store, result } = renderTool();
    expect(result.current.verifyHint.hasSeen).toBe(false);

    act(() => result.current.verifyHint.setHasSeen(true));
    expect(store.getState().receiveVerifyHint.hasSeenReceiveVerifyHint).toBe(true);
    expect(result.current.verifyHint.hasSeen).toBe(true);

    act(() => result.current.verifyHint.setHasSeen(false));
    expect(store.getState().receiveVerifyHint.hasSeenReceiveVerifyHint).toBe(false);
  });
});
