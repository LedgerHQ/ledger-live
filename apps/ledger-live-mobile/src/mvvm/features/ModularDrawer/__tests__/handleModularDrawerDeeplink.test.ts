import { handleModularDrawerDeeplink } from "../handleModularDrawerDeeplink";
import { openModularDrawer } from "~/reducers/modularDrawer";
import { findCryptoCurrencyByKeyword, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getStateFromPath } from "@react-navigation/native";
import { callbackRegistry } from "LLM/features/ModularDrawer/hooks/useCallbackRegistry/registries";
import { navigationRef } from "~/rootnavigation";
import { NavigatorName, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import type { AccountCallback } from "LLM/features/ModularDrawer/hooks/useCallbackRegistry/types";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { makeEmptyTokenAccount } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import {
  LegacyAccountEntrySchema,
  accountsSlice,
  legacyAccountsSynced,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";

jest.mock("~/reducers/modularDrawer", () => ({
  ...jest.requireActual("~/reducers/modularDrawer"),
  openModularDrawer: jest.fn(),
}));

jest.mock("@domain/entity-currency-crypto", () => ({
  ...jest.requireActual("@domain/entity-currency-crypto"),
  findCryptoCurrencyByKeyword: jest.fn(),
}));

jest.mock("@react-navigation/native", () => ({
  getStateFromPath: jest.fn(),
}));

jest.mock("LLM/features/ModularDrawer/hooks/useCallbackRegistry/registries", () => ({
  callbackRegistry: {
    register: jest.fn(),
    unregister: jest.fn(),
    get: jest.fn(),
    has: jest.fn(),
    clear: jest.fn(),
    keys: jest.fn(),
  },
}));

jest.mock("LLM/features/ModularDrawer/utils/callbackIdGenerator", () => ({
  generateCallbackId: jest.fn(() => "test-callback-id"),
}));

jest.mock("~/rootnavigation", () => ({
  navigationRef: {
    current: {
      navigate: jest.fn(),
    },
  },
  isReadyRef: { current: true },
}));

const mockGetStateFromPath = jest.mocked(getStateFromPath);
const mockFindCryptoCurrencyByKeyword = jest.mocked(findCryptoCurrencyByKeyword);
const mockOpenModularDrawer = jest.mocked(openModularDrawer);
const mockCallbackRegistry = jest.mocked(callbackRegistry);

const receiveConfirmation = (params: object) => [
  NavigatorName.ReceiveFunds,
  { screen: ScreenName.ReceiveConfirmation, params },
];

describe("handleModularDrawerDeeplink", () => {
  const mockDispatch = jest.fn();
  const mockConfig = {} as Parameters<typeof getStateFromPath>[1];
  const mockGetState = () =>
    ({
      featureFlags: { resolved: { newReceiveFlow: { enabled: false } } },
    }) as unknown as State;
  const mockNavigationState = { routes: [], index: 0 };

  const mockBitcoin = getCryptoCurrencyById("bitcoin");
  const mockEthereum = getCryptoCurrencyById("ethereum");

  const entry = LegacyAccountEntrySchema.parse(mockAccountEntry());
  const token = mockTokenCurrency();
  const parentAccount = {
    ...genAccount("eth", { currency: mockEthereum }),
    id: entry.legacyId,
  };
  const tokenAccount = makeEmptyTokenAccount(parentAccount, token);
  const newReceiveFlowState = () =>
    ({
      featureFlags: { resolved: { newReceiveFlow: { enabled: true } } },
      accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced([entry])),
      accounts: { active: [{ ...parentAccount, subAccounts: [tokenAccount] }] },
    }) as unknown as State;

  const selectOnReceiveDrawer = (
    selection: Parameters<AccountCallback>,
    {
      searchParams = new URLSearchParams(),
      getState = mockGetState,
    }: { searchParams?: URLSearchParams; getState?: () => State } = {},
  ) => {
    handleModularDrawerDeeplink("receive", searchParams, mockDispatch, mockConfig, getState);
    const onAccountSelected = mockCallbackRegistry.register.mock.calls[0][1] as AccountCallback;
    onAccountSelected(...selection);
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetStateFromPath.mockReturnValue(mockNavigationState);
  });

  describe("receive deeplink", () => {
    it("should dispatch openModularDrawer without currency and register callback", () => {
      const searchParams = new URLSearchParams();

      handleModularDrawerDeeplink("receive", searchParams, mockDispatch, mockConfig, mockGetState);

      expect(mockCallbackRegistry.register).toHaveBeenCalledWith(
        "test-callback-id",
        expect.any(Function),
      );
      expect(mockOpenModularDrawer).toHaveBeenCalledWith({
        currencies: undefined,
        flow: "receive_flow",
        source: "deeplink",
        areCurrenciesFiltered: false,
        enableAccountSelection: true,
        callbackId: "test-callback-id",
      });
      expect(mockDispatch).toHaveBeenCalledTimes(1);
      expect(mockGetStateFromPath).toHaveBeenCalledWith("portfolio", mockConfig);
    });

    it("should route the selected account through the receive routing", () => {
      selectOnReceiveDrawer([parentAccount]);

      expect(navigationRef.current?.navigate).toHaveBeenCalledWith(
        ...receiveConfirmation({
          accountId: parentAccount.id,
          parentId: undefined,
          currency: mockEthereum,
          hideBackButton: true,
        }),
      );
    });

    it("should receive a selected token on its parent account", () => {
      selectOnReceiveDrawer([tokenAccount, parentAccount]);

      expect(navigationRef.current?.navigate).toHaveBeenCalledWith(
        ...receiveConfirmation({
          accountId: parentAccount.id,
          parentId: parentAccount.id,
          currency: token,
          hideBackButton: true,
        }),
      );
    });

    it("should receive a token selected without its parent account on the token parent id", () => {
      selectOnReceiveDrawer([tokenAccount]);

      expect(navigationRef.current?.navigate).toHaveBeenCalledWith(
        ...receiveConfirmation({
          accountId: parentAccount.id,
          parentId: undefined,
          currency: token,
          hideBackButton: true,
        }),
      );
    });

    it("should open the new receive flow on the selected token with the deeplink source", () => {
      selectOnReceiveDrawer([tokenAccount, parentAccount], {
        searchParams: new URLSearchParams({ deeplinkSource: "custom-source" }),
        getState: newReceiveFlowState,
      });

      expect(navigationRef.current?.navigate).toHaveBeenCalledWith(NavigatorName.Receive, {
        screen: ScreenName.ReceiveAddress,
        params: { accountUUID: entry.accountUUID, assetId: token.id, source: "custom-source" },
      });
    });

    it("should dispatch openModularDrawer with currency and register callback", () => {
      const searchParams = new URLSearchParams({ currency: "bitcoin" });
      mockFindCryptoCurrencyByKeyword.mockReturnValueOnce(mockBitcoin);

      handleModularDrawerDeeplink("receive", searchParams, mockDispatch, mockConfig, mockGetState);

      expect(mockFindCryptoCurrencyByKeyword).toHaveBeenCalledWith("bitcoin");
      expect(mockCallbackRegistry.register).toHaveBeenCalledWith(
        "test-callback-id",
        expect.any(Function),
      );
      expect(mockOpenModularDrawer).toHaveBeenCalledWith({
        currencies: ["bitcoin"],
        flow: "receive_flow",
        source: "deeplink",
        areCurrenciesFiltered: true,
        enableAccountSelection: true,
        callbackId: "test-callback-id",
      });
      expect(mockDispatch).toHaveBeenCalledTimes(1);
    });

    it("should handle undefined currency gracefully when currency not found", () => {
      const searchParams = new URLSearchParams({ currency: "invalid-currency" });
      mockFindCryptoCurrencyByKeyword.mockReturnValueOnce(undefined);

      handleModularDrawerDeeplink("receive", searchParams, mockDispatch, mockConfig, mockGetState);

      expect(mockCallbackRegistry.register).toHaveBeenCalledWith(
        "test-callback-id",
        expect.any(Function),
      );
      expect(mockOpenModularDrawer).toHaveBeenCalledWith({
        currencies: undefined,
        flow: "receive_flow",
        source: "deeplink",
        areCurrenciesFiltered: false,
        enableAccountSelection: true,
        callbackId: "test-callback-id",
      });
    });
  });

  describe("add-account deeplink", () => {
    it("should dispatch openModularDrawer without currency", () => {
      const searchParams = new URLSearchParams();

      handleModularDrawerDeeplink(
        "add-account",
        searchParams,
        mockDispatch,
        mockConfig,
        mockGetState,
      );

      expect(mockOpenModularDrawer).toHaveBeenCalledWith({
        currencies: undefined,
        flow: "add-account",
        source: "deeplink",
        areCurrenciesFiltered: false,
      });
      expect(mockDispatch).toHaveBeenCalledTimes(1);
      expect(mockGetStateFromPath).toHaveBeenCalledWith("portfolio", mockConfig);
    });

    it("should dispatch openModularDrawer with currency", () => {
      const searchParams = new URLSearchParams({ currency: "ethereum" });
      mockFindCryptoCurrencyByKeyword.mockReturnValueOnce(mockEthereum);

      handleModularDrawerDeeplink(
        "add-account",
        searchParams,
        mockDispatch,
        mockConfig,
        mockGetState,
      );

      expect(mockFindCryptoCurrencyByKeyword).toHaveBeenCalledWith("ethereum");
      expect(mockOpenModularDrawer).toHaveBeenCalledWith({
        currencies: ["ethereum"],
        flow: "add-account",
        source: "deeplink",
        areCurrenciesFiltered: true,
      });
      expect(mockDispatch).toHaveBeenCalledTimes(1);
    });

    it("should handle undefined currency gracefully when currency not found", () => {
      const searchParams = new URLSearchParams({ currency: "unknown" });
      mockFindCryptoCurrencyByKeyword.mockReturnValueOnce(undefined);

      handleModularDrawerDeeplink(
        "add-account",
        searchParams,
        mockDispatch,
        mockConfig,
        mockGetState,
      );

      expect(mockOpenModularDrawer).toHaveBeenCalledWith({
        currencies: undefined,
        flow: "add-account",
        source: "deeplink",
        areCurrenciesFiltered: false,
      });
    });
  });

  describe("navigation state", () => {
    it("should return navigation state for portfolio", () => {
      const searchParams = new URLSearchParams();

      const result = handleModularDrawerDeeplink(
        "receive",
        searchParams,
        mockDispatch,
        mockConfig,
        mockGetState,
      );

      expect(result).toBe(mockNavigationState);
      expect(mockGetStateFromPath).toHaveBeenCalledWith("portfolio", mockConfig);
    });
  });

  describe("source parameter handling", () => {
    it("should use deeplinkSource when provided", () => {
      const searchParams = new URLSearchParams({
        deeplinkSource: "custom-source",
        currency: "bitcoin",
      });
      mockFindCryptoCurrencyByKeyword.mockReturnValueOnce(mockBitcoin);
      handleModularDrawerDeeplink("receive", searchParams, mockDispatch, mockConfig, mockGetState);

      expect(mockOpenModularDrawer).toHaveBeenCalledWith({
        currencies: ["bitcoin"],
        flow: "receive_flow",
        source: "custom-source",
        areCurrenciesFiltered: true,
        enableAccountSelection: true,
        callbackId: "test-callback-id",
      });
    });

    it("should use ajs_prop_source when provided", () => {
      const searchParams = new URLSearchParams({ ajs_prop_source: "analytics-source" });

      handleModularDrawerDeeplink(
        "add-account",
        searchParams,
        mockDispatch,
        mockConfig,
        mockGetState,
      );

      expect(mockOpenModularDrawer).toHaveBeenCalledWith({
        currencies: undefined,
        flow: "add-account",
        source: "analytics-source",
        areCurrenciesFiltered: false,
      });
    });

    it("should default to 'deeplink' when neither deeplinkSource nor ajs_prop_source is provided", () => {
      const searchParams = new URLSearchParams();

      handleModularDrawerDeeplink(
        "add-account",
        searchParams,
        mockDispatch,
        mockConfig,
        mockGetState,
      );

      expect(mockOpenModularDrawer).toHaveBeenCalledWith({
        currencies: undefined,
        flow: "add-account",
        source: "deeplink",
        areCurrenciesFiltered: false,
      });
    });
  });
});
