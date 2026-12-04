import {
  act,
  render,
  renderHook,
  type RenderHookOptions,
  type RenderOptions,
} from "@testing-library/react";
import React, { Suspense, type ReactElement, type ReactNode } from "react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { accountDataExtra, type AccountDataSource } from "@domain/api-account-data";
import {
  accountsSlice,
  discoveredAccountsSlice,
  remoteAccountsAdded,
} from "@domain/entity-account";
import { accountBalancesSlice } from "@domain/entity-account-balance";
import { mockAccountAssetBalance } from "@domain/entity-account-balance/schema.mock";
import { AccountDataSourceIdSchema, accountDataSlice } from "@domain/entity-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { accountFamilyTronSlice } from "@domain/entity-account-family-tron";
import { mockAccountTronResources } from "@domain/entity-account-family-tron/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { I18nTestProvider, type I18nTestProviderProps } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { createCoinUIMiddleware, type CoinUIHost } from "@features/platform-coin-ui";
import type { TronCoinUIHost, TronSuperRepresentative } from "../host";

const descriptor = mockAddressAccountDescriptor();
export const testAccountUUID = computeAccountUUID(descriptor);

type Reads = {
  /** Absent: the balance is never read. */
  balance?: { balance: string; spendableBalance: string };
  /** Absent: the resources are never read. */
  resources?: Parameters<typeof mockAccountTronResources>[0];
};

// The middleware is fixed at store creation; the wrapper picks the host the test renders with.
const hostOfStore = new WeakMap<object, { current: CoinUIHost }>();

const delegatingHost = (hostRef: { current: CoinUIHost }): CoinUIHost => ({
  useFormatAmount: () => hostRef.current.useFormatAmount(),
  useDiscreetMode: () => hostRef.current.useDiscreetMode(),
  useEarnLabel: () => hostRef.current.useEarnLabel(),
  useAddressExplorerUrl: accountUUID => hostRef.current.useAddressExplorerUrl(accountUUID),
  useCanEarn: accountUUID => hostRef.current.useCanEarn(accountUUID),
  useNavigate: () => hostRef.current.useNavigate(),
});

const never = <T,>() => new Promise<T>(() => undefined);

export function makeTronTestStore({ balance, resources }: Reads = {}) {
  const source: AccountDataSource = {
    id: AccountDataSourceIdSchema.parse("test"),
    supports: () => true,
    read: {
      balance: () =>
        balance
          ? Promise.resolve([mockAccountAssetBalance({ assetId: "tron", ...balance })])
          : never(),
      "tron:resources": () =>
        resources ? Promise.resolve(mockAccountTronResources(resources)) : never(),
    },
  };
  const hostRef = { current: makeTronHost().coinUIHost };
  const store = configureStore({
    reducer: {
      accountData: accountDataSlice.reducer,
      accountEntries: accountsSlice.reducer,
      discoveredAccounts: discoveredAccountsSlice.reducer,
      accountBalances: accountBalancesSlice.reducer,
      accountFamilyTron: accountFamilyTronSlice.reducer,
    },
    middleware: getDefault =>
      getDefault({ thunk: { extraArgument: accountDataExtra([source]) } }).concat(
        createCoinUIMiddleware({ loaders: {}, loadHost: async () => delegatingHost(hostRef) }),
      ),
  });
  hostOfStore.set(store, hostRef);
  store.dispatch(remoteAccountsAdded([{ accountUUID: testAccountUUID, descriptor }]));
  return store;
}

type HostOptions = {
  superRepresentatives?: ReadonlyArray<TronSuperRepresentative>;
  canEarn?: boolean;
  discreet?: boolean;
};

const TRX = 1e6;

/** The hosts formatting `1500000` as `1.5 TRX` and `***` when discreet, and the navigation they record. */
export function makeTronHost({
  superRepresentatives = [],
  canEarn = true,
  discreet = false,
}: HostOptions = {}) {
  const navigate = jest.fn();
  const host: TronCoinUIHost = { useSuperRepresentatives: () => superRepresentatives };
  const coinUIHost: CoinUIHost = {
    useFormatAmount: () => (_assetId, amount, options) =>
      options?.discreet ? "***" : `${Number(amount) / TRX} TRX`,
    useDiscreetMode: () => discreet,
    useEarnLabel: () => "Earn",
    useAddressExplorerUrl: () => address => `https://tronscan.org/#/address/${address}`,
    useCanEarn: () => canEarn,
    useNavigate: () => navigate,
  };
  return { host, coinUIHost, navigate };
}

const webWording = {
  en: {
    translation: {
      account: {
        availableBalance: "Available balance",
        availableBalanceTooltip: "Funds you can use right now.",
        frozenAssets: "Frozen assets",
        frozenAssetsTooltip: "Frozen assets are used in the Tron voting process.",
        bandwidth: "Bandwidth",
        bandwidthTooltip: "Freeze assets to gain bandwidth",
        energy: "Energy",
        energyTooltip: "Freeze assets to gain energy",
      },
      common: { manage: "Manage" },
      delegation: {
        validator: "Validator",
        amount: "Amount",
        duration: "Duration",
        durationDays: "{{count}} day",
        durationDays_other: "{{count}} days",
        durationJustStarted: "Just started",
        title: "Earn rewards",
      },
      tron: {
        voting: {
          header: "Votes",
          percentageTP: "% of votes cast",
          noRewards: "No rewards available",
          nextRewardsDate: "Rewards can be claimed {{date}}",
          claimRewards: "Claim rewards",
          claimAvailableRewards: "Claim {{amount}}",
          emptyState: {
            description: "You can now earn rewards by freezing and voting.",
            info: "How voting works",
            votesDesc:
              "Cast your votes for one or more representatives to start earning staking rewards.",
            vote: "Cast votes",
            voteExisting: "Manage votes",
          },
          remainingVotes: {
            title: "You still have {{amount}} votes remaining",
            description: "You can cast your remaining votes to earn more rewards",
            button: "Vote now",
          },
        },
      },
    },
  },
};

export const testOpenExternal = jest.fn();

/** The store, the app host, the English wording the Tron slots read and a link opener, as a `render` wrapper. */
export function tronTestWrapper(
  store = makeTronTestStore(),
  coinUIHost: CoinUIHost = makeTronHost().coinUIHost,
  wording: I18nTestProviderProps["resources"] = webWording,
) {
  const hostRef = hostOfStore.get(store);
  if (hostRef) hostRef.current = coinUIHost;
  return function TronTestWrapper({ children }: { children: ReactNode }) {
    return (
      <Provider store={store}>
        <LinkingProvider config={{ openExternal: testOpenExternal }}>
          <I18nTestProvider resources={wording}>
            <Suspense fallback={null}>{children}</Suspense>
          </I18nTestProvider>
        </LinkingProvider>
      </Provider>
    );
  };
}

/** Renders a hook inside the wrapper and waits for the lazily loaded app host the slots suspend on. */
export function renderHookSettled<Result, Props>(
  callback: (props: Props) => Result,
  options?: RenderHookOptions<Props>,
) {
  return act(async () => renderHook(callback, options));
}

/** Renders a component inside the wrapper and waits for the lazily loaded app host the slots suspend on. */
export function renderSettled(ui: ReactElement, options?: RenderOptions) {
  return act(async () => render(ui, options));
}
