import type { AccountId, AnyAccountId } from "@ledgerhq/types-live";
import React from "react";
import { Text } from "react-native";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
  countervaluesTestUserSettings,
  createStore,
  renderWithReactQuery,
  screen,
  withFlagOverrides,
} from "@tests/test-renderer";
import { server, http, HttpResponse, delay } from "@tests/server";
import { mockData } from "@ledgerhq/live-common/modularDrawer/__mocks__/dada.mock";
import { mockStablecoinsResponse } from "@domain/api-aggregated-assets/mock/stablecoins";
import { cardApiExtra } from "@shared/api-services";
import { getEnv } from "@shared/env";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { AccountIdSchema, accountsSlice, legacyAccountsSynced } from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { TokenCurrencySchema } from "@domain/entity-currency-token";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import { importCountervalues, pairId } from "@domain/entity-market-countervalues";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { makeEmptyTokenAccount } from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { NavigatorName, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import type { Contact } from "@domain/entity-contact";
import { mockContact, mockMeContact } from "@domain/entity-contact/schema.mock";
import PayTabNavigator from "LLM/features/PayTab";
import OperationsHistoryNavigator from "LLM/features/OperationsHistory/Navigator";
import SendWorkflow from "LLM/features/Send";
import { ModularDrawerWrapper } from "LLM/features/ModularDrawer";
import reducers from "~/reducers";
import { applyLlmRTKApiMiddlewares } from "~/context/rtkQueryApi";

export const EMPTY_TITLE = "Pay and get paid";
export const EMPTY_DESCRIPTION = "Start by depositing stablecoin to your wallet";
export const FEATURE_TOUR_ROW = "Request payments";
export const FEATURE_TOUR_CTA = "Explore Pay";

const ethereum = getCryptoCurrencyById("ethereum");
const usd = getFiatCurrencyByTicker("USD");
export const usdc = TokenCurrencySchema.parse({
  type: "TokenCurrency",
  id: "ethereum/erc20/usd__coin",
  parentCurrencyId: ethereum.id,
  contractAddress: "0xA0b86991c6218b36c1D19D4a2e9Eb0cE3606eB48",
  tokenType: "erc20",
  ticker: "USDC",
  name: "USD Coin",
  units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
});
const uni = TokenCurrencySchema.parse({
  type: "TokenCurrency",
  id: "ethereum/erc20/uniswap",
  parentCurrencyId: ethereum.id,
  contractAddress: "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984",
  tokenType: "erc20",
  ticker: "UNI",
  name: "Uniswap",
  units: [{ name: "Uniswap", code: "UNI", magnitude: 18 }],
});
export const payTabEthAccount = genAccount("pay-tab-eth", { currency: ethereum });
const payTabEthDescriptor = fromLegacyAccount(payTabEthAccount);
export const payTabEthAccountUUID = computeAccountUUID(payTabEthDescriptor);
const payTabAccountEntries = accountsSlice.reducer(
  undefined,
  legacyAccountsSynced([
    {
      accountUUID: payTabEthAccountUUID,
      descriptor: payTabEthDescriptor,
      legacyId: AccountIdSchema.parse(payTabEthAccount.id),
    },
  ]),
);
const payTabUsdcAccount = genTokenAccount(0, payTabEthAccount, usdc);
const payTabUniAccount = genTokenAccount(0, payTabEthAccount, uni);

type TestStackParamList = {
  PayTabTest: undefined;
  [NavigatorName.ReceiveFunds]:
    | {
        screen: ScreenName.ReceiveProvider;
        params: { manifestId: string; fromMenu: boolean; noahAuth?: "createAccount" | "logIn" };
      }
    | {
        screen: ScreenName.ReceiveConfirmation;
        params: { accountId: AnyAccountId; parentId?: AccountId };
      };
  [NavigatorName.Receive]: {
    screen: ScreenName.ReceiveAddress;
    params: { accountUUID: string; assetId: string };
  };
  [NavigatorName.MyWallet]:
    | {
        screen: typeof ScreenName.MyWalletContacts;
        params?: { title?: string };
      }
    | {
        screen: typeof ScreenName.MyWalletContactDetail;
        params: { contactId: string };
      }
    | undefined;
  [NavigatorName.SendFunds]:
    | {
        screen: ScreenName.SendCoin;
        params?: { currencyIds?: string[] };
      }
    | undefined;
  [NavigatorName.SendFlow]:
    | {
        params?: {
          account?: { id: string };
          recipient?: string;
          skipRecipientStep?: boolean;
          source?: string;
        };
      }
    | undefined;
  [NavigatorName.OperationsHistory]:
    | {
        screen: ScreenName.OperationsList;
        params?: { historyTab?: string; asset?: string };
      }
    | undefined;
};

const Stack = createNativeStackNavigator<TestStackParamList>();

function ReceiveFundsScreen({
  route,
}: NativeStackScreenProps<TestStackParamList, NavigatorName.ReceiveFunds>) {
  return (
    <Text testID="receive-funds-screen">
      {route.params.screen}:
      {"manifestId" in route.params.params
        ? route.params.params.manifestId
        : route.params.params.accountId}
    </Text>
  );
}

function ReceiveAddressScreen({
  route,
}: NativeStackScreenProps<TestStackParamList, NavigatorName.Receive>) {
  return (
    <Text testID="receive-address-screen">
      {route.params.params.accountUUID}:{route.params.params.assetId}
    </Text>
  );
}

function MyWalletContactsScreen({
  route,
}: NativeStackScreenProps<TestStackParamList, NavigatorName.MyWallet>) {
  const screenName = route.params?.screen;
  const params = route.params?.params;
  const detail = params && "contactId" in params ? params.contactId : undefined;
  const title = params && "title" in params ? params.title : undefined;

  return (
    <Text
      testID={
        screenName === ScreenName.MyWalletContactDetail
          ? "my-wallet-contact-detail-screen"
          : "my-wallet-contacts-screen"
      }
    >
      {[screenName, title ?? detail].filter(Boolean).join(":")}
    </Text>
  );
}

function SendFundsScreen({
  route,
}: NativeStackScreenProps<TestStackParamList, NavigatorName.SendFunds>) {
  return (
    <Text testID="send-funds-screen">
      {route.params?.screen}:{route.params?.params?.currencyIds?.join(",") ?? ""}
    </Text>
  );
}

const DADA_URLS = [
  "https://dada.api.ledger-test.com/v1/assets",
  "https://dada.api.ledger.com/v1/assets",
];

type RenderPayTabOptions = Readonly<{
  hasSeenFeatureTour?: boolean;
  holdsUsdc?: boolean;
  holdsEmptyUsdc?: boolean;
  holdsUni?: boolean;
  cryptoOnly?: boolean;
  contacts?: Contact[];
  contactsEnabled?: boolean;
  signedInCard?: boolean;
  cardEnabled?: boolean;
  cardLiveApp?: boolean;
  cardDisclaimer?: boolean;
}>;

function withUsdcHoldings(state: State): State {
  return {
    ...state,
    accounts: { active: [{ ...payTabEthAccount, subAccounts: [payTabUsdcAccount] }] },
    countervalues: {
      ...state.countervalues,
      rates: importCountervalues(
        { status: {}, [pairId({ from: usdc, to: usd })]: { latest: 1 } },
        countervaluesTestUserSettings,
      ),
    },
  };
}

function withEmptyUsdcHoldings(state: State): State {
  const emptyUsdc = makeEmptyTokenAccount(payTabEthAccount, usdc);
  return {
    ...state,
    accounts: { active: [{ ...payTabEthAccount, subAccounts: [emptyUsdc] }] },
  };
}

function withCryptoOnly(state: State): State {
  return {
    ...state,
    accounts: { active: [{ ...payTabEthAccount, subAccounts: [] }] },
  };
}

function withUniHoldings(state: State): State {
  return {
    ...state,
    accounts: { active: [{ ...payTabEthAccount, subAccounts: [payTabUniAccount] }] },
  };
}

export function seedContacts(count: number): Contact[] {
  return [
    mockMeContact(),
    ...Array.from({ length: count }, (_, index) =>
      mockContact({ id: `contact-${index}`, name: `Contact ${index}` }),
    ),
  ];
}

function dadaResponse(request: Request) {
  const categories = new URL(request.url).searchParams.get("categories");
  if (categories === "stablecoins") return HttpResponse.json(mockStablecoinsResponse);
  return HttpResponse.json(mockData);
}

export function setDada(mode: "hang" | "error") {
  server.use(
    ...DADA_URLS.map(url =>
      http.get(url, async ({ request }) => {
        if (mode === "hang") await delay("infinite");
        const isAmountQuery = new URL(request.url).searchParams.has("currencyIds");
        if (isAmountQuery && mode === "error") return HttpResponse.json(null, { status: 500 });
        return dadaResponse(request);
      }),
    ),
  );
}

export function holdDada() {
  let release!: () => void;
  const gate = new Promise<void>(resolve => {
    release = resolve;
  });
  server.use(
    ...DADA_URLS.map(url =>
      http.get(url, async ({ request }) => {
        await gate;
        return dadaResponse(request);
      }),
    ),
  );
  return () => release();
}

const USDC_META_CURRENCY_ID = "urn:crypto:meta-currency:usd_coin";

// MAD sends `additionalData`, the balance query does not: only MAD's stablecoin call gets USDC.
export function mockStablecoinMadCatalog() {
  const usdcOnly = {
    ...mockData,
    cryptoAssets: { [USDC_META_CURRENCY_ID]: mockData.cryptoAssets[USDC_META_CURRENCY_ID] },
  };
  server.use(
    ...DADA_URLS.map(url =>
      http.get(url, ({ request }) => {
        const params = new URL(request.url).searchParams;
        const isStablecoinMad =
          params.get("categories") === "stablecoins" && params.has("additionalData");
        return isStablecoinMad ? HttpResponse.json(usdcOnly) : dadaResponse(request);
      }),
    ),
  );
}

export function mockFullAssetCatalog() {
  server.use(...DADA_URLS.map(url => http.get(url, () => HttpResponse.json(mockData))));
}

function getPayTabRenderInput({
  hasSeenFeatureTour = true,
  holdsUsdc = false,
  holdsEmptyUsdc = false,
  holdsUni = false,
  cryptoOnly = false,
  contacts,
  contactsEnabled = false,
  signedInCard = false,
  cardEnabled = true,
  cardLiveApp = false,
  cardDisclaimer = false,
}: RenderPayTabOptions = {}) {
  const content = (
    <>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: "none" }}>
        <Stack.Screen name="PayTabTest" component={PayTabNavigator} />
        <Stack.Screen name={NavigatorName.ReceiveFunds} component={ReceiveFundsScreen} />
        <Stack.Screen name={NavigatorName.Receive} component={ReceiveAddressScreen} />
        <Stack.Screen name={NavigatorName.MyWallet} component={MyWalletContactsScreen} />
        <Stack.Screen name={NavigatorName.SendFunds} component={SendFundsScreen} />
        <Stack.Screen name={NavigatorName.SendFlow} component={SendWorkflow} />
        <Stack.Screen
          name={NavigatorName.OperationsHistory}
          component={OperationsHistoryNavigator}
        />
      </Stack.Navigator>
      <ModularDrawerWrapper />
    </>
  );
  const overrideInitialState = withFlagOverrides(
    {
      llmModularDrawer: {
        enabled: true,
        params: { enableModularization: true, searchDebounceTime: 0 },
      },
      newSendFlow: {
        enabled: true,
        params: { families: ["evm"], excludedCurrencyIds: [] },
      },
      ...(contactsEnabled ? { lwmContacts: { enabled: true, params: { newBadge: false } } } : {}),
      lwmPayTab: {
        enabled: true,
        params: {
          card_native: cardEnabled,
          card_live_app: cardLiveApp,
          card_disclaimer: cardDisclaimer,
        },
      },
    },
    state => {
      const next: State = {
        ...state,
        payCardFeatureTour: { ...state.payCardFeatureTour, hasSeenFeatureTour },
        accountEntries: payTabAccountEntries,
        ...(signedInCard
          ? {
              payCardAuth: {
                hasCard: true,
                pendingLoginType: null,
                status: "signedIn" as const,
                isSessionResolving: false,
              },
            }
          : {}),
        ...(contacts ? { contacts: { contacts } } : {}),
      };
      if (holdsUsdc) return withUsdcHoldings(next);
      if (holdsEmptyUsdc) return withEmptyUsdcHoldings(next);
      if (holdsUni) return withUniHoldings(next);
      if (cryptoOnly) return withCryptoOnly(next);
      return next;
    },
  );

  return { content, overrideInitialState };
}

export function renderPayTab(options: RenderPayTabOptions = {}) {
  const { content, overrideInitialState } = getPayTabRenderInput(options);
  return renderWithReactQuery(content, { overrideInitialState });
}

export function renderPayTabWithCardApi() {
  const { content, overrideInitialState } = getPayTabRenderInput({ signedInCard: true });
  const initialStore = createStore({ overrideInitialState });
  const store = configureStore({
    reducer: reducers,
    middleware: getDefaultMiddleware =>
      applyLlmRTKApiMiddlewares(
        getDefaultMiddleware({
          serializableCheck: false,
          immutableCheck: false,
          thunk: {
            extraArgument: cardApiExtra({
              getCardApiBaseUrl: () => getEnv("CARD_BAANX_API_URL"),
              getCardBaanxClientKey: () => getEnv("CARD_BAANX_CLIENT_KEY"),
              isCardUsEnv: () => false,
              readCardSession: () => Promise.resolve({ token: "session-token", sessionId: 1 }),
              isCardSessionCurrent: () => true,
              refreshCardSession: () => Promise.resolve({ kind: "session-replaced" as const }),
            }),
          },
        }),
      ),
    preloadedState: initialStore.getState(),
    devTools: false,
  });
  const result = renderWithReactQuery(<Provider store={store}>{content}</Provider>, {
    overrideInitialState,
  });
  return { ...result, store };
}

export async function selectUsdcOnEthereum(user: Awaited<ReturnType<typeof renderPayTab>>["user"]) {
  await user.press(await screen.findByTestId("action-tile-request"));
  await user.press(await screen.findByTestId("asset-item-USDC"));
  expect(await screen.findByText(/select network/i)).toBeVisible();
  await user.press(await screen.findByTestId("network-item-Ethereum"));
  expect(await screen.findByText(/select account/i)).toBeVisible();
  await user.press(await screen.findByTestId("account-item"));
}
