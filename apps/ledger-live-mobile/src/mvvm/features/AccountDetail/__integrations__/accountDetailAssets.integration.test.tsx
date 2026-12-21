import React from "react";
import { Text } from "react-native";
import BigNumber from "bignumber.js";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { maticEth, usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import type { Account, DistributionItem, TokenAccount } from "@ledgerhq/types-live";
import { render, screen, within, withFlagOverrides } from "@tests/test-renderer";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { BASE_NAVIGATOR_ID, NavigatorName, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import AccountScreen from "../AccountScreen";
import { ACCOUNT_DETAIL_TEST_IDS } from "../testIds";
import {
  XRP_ACCOUNT,
  XRP_IOU_TOKEN_ACCOUNT,
  XRP_MPT_TOKEN_ACCOUNT,
  makeFrozenTokenAccount,
} from "~/families/xrp/__mocks__/account.mock";

const mockUseDistribution = jest.fn();

jest.mock("~/actions/general", () => ({
  ...jest.requireActual("~/actions/general"),
  useDistribution: (...args: unknown[]) => mockUseDistribution(...args),
}));

function withBalance<T extends Account | TokenAccount>(account: T, balance: string): T {
  return { ...account, balance: new BigNumber(balance), spendableBalance: new BigNumber(balance) };
}

const ethRoot = genAccount("account-detail-assets-eth", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 2,
  subAccountsCount: 0,
});
const ethAccount: Account = {
  ...withBalance(ethRoot, "1000000000000000000"),
  subAccounts: [
    withBalance(genTokenAccount(0, ethRoot, usdcToken), "5000000"),
    withBalance(genTokenAccount(1, ethRoot, maticEth), "0"),
  ],
};
const baseAccount = withBalance(
  genAccount("account-detail-assets-base", {
    currency: getCryptoCurrencyById("base"),
    operationsSize: 2,
    subAccountsCount: 0,
  }),
  "1000000000000000000",
);
const assetHubAccount = withBalance(
  genAccount("account-detail-assets-asset-hub", {
    currency: getCryptoCurrencyById("assethub_polkadot"),
    operationsSize: 2,
    subAccountsCount: 0,
  }),
  "10000000000",
);
const emptyBtcAccount = genAccount("account-detail-assets-empty", {
  currency: getCryptoCurrencyById("bitcoin"),
  operationsSize: 0,
});
const algorandAccount = withBalance(
  genAccount("account-detail-assets-algorand", {
    currency: getCryptoCurrencyById("algorand"),
    operationsSize: 2,
  }),
  "5000000",
);
const stellarAccount = withBalance(
  genAccount("account-detail-assets-stellar", {
    currency: getCryptoCurrencyById("stellar"),
    operationsSize: 2,
  }),
  "5000000",
);

const xrpAccount = withBalance(
  genAccount("account-detail-assets-xrp", {
    currency: getCryptoCurrencyById("ripple_testnet"),
    operationsSize: 2,
  }),
  "5000000",
);

const xrpWithFrozenIou: Account = {
  ...withBalance(XRP_ACCOUNT, "5000000"),
  subAccounts: [
    withBalance(makeFrozenTokenAccount(XRP_IOU_TOKEN_ACCOUNT), "5"),
    withBalance(XRP_MPT_TOKEN_ACCOUNT, "3"),
  ],
};

const Stack = createNativeStackNavigator<BaseNavigatorStackParamList, typeof BASE_NAVIGATOR_ID>();

type AssetDetailTarget = { screen?: string; params?: { currencyId?: string; source?: string } };

function AssetDetailProbe({ route }: Readonly<{ route: { params?: AssetDetailTarget } }>) {
  const { screen, params } = route.params ?? {};
  return (
    <Text testID="asset-detail-target">{`${screen}|${params?.currencyId}|${params?.source}`}</Text>
  );
}

type Settings = Readonly<{ blacklistedTokenIds?: string[]; hideEmptyTokenAccounts?: boolean }>;

function renderAccount(
  account: Account,
  { blacklistedTokenIds = [], hideEmptyTokenAccounts = false }: Settings = {},
) {
  return render(
    <Stack.Navigator id={BASE_NAVIGATOR_ID} screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name={ScreenName.Account}
        component={AccountScreen}
        initialParams={{ accountId: account.id }}
      />
      <Stack.Screen name={NavigatorName.AssetDetail} component={AssetDetailProbe as never} />
    </Stack.Navigator>,
    {
      overrideInitialState: (state: State): State => {
        const withFlag = withFlagOverrides({
          accountDetail: { enabled: true },
          lwmWallet40: { enabled: true },
        })(state);
        return {
          ...withFlag,
          accounts: {
            ...withFlag.accounts,
            active: [
              ethAccount,
              baseAccount,
              assetHubAccount,
              emptyBtcAccount,
              algorandAccount,
              stellarAccount,
              xrpAccount,
              xrpWithFrozenIou,
            ],
          },
          settings: { ...withFlag.settings },
          settingsAssetManagement: {
            ...state.settingsAssetManagement,
            blacklistedTokenIds: blacklistedTokenIds,
            hideEmptyTokenAccounts: hideEmptyTokenAccounts,
          },
        };
      },
    },
  );
}

function enableXrpTokenStandards(enabledTokenStandards: string[]) {
  LiveConfig.setProvider({
    getValueByKey: (key: string) =>
      key === "config_currency_ripple_testnet" ? { enabledTokenStandards } : undefined,
  });
}

describe("AccountDetail assets", () => {
  let savedProvider: typeof LiveConfig.instance.provider;

  beforeEach(() => {
    savedProvider = LiveConfig.instance.provider;
    mockUseDistribution.mockReturnValue({ list: [], bySlug: {}, isLoading: false });
  });

  afterEach(() => {
    LiveConfig.instance.provider = savedProvider;
  });

  it("lists the coin and its tokens with their balances", async () => {
    renderAccount(ethAccount);

    const section = await screen.findByTestId(ACCOUNT_DETAIL_TEST_IDS.assets);
    expect(within(section).getByText("Assets")).toBeVisible();
    expect(within(section).getByTestId("assetItem-Ethereum")).toBeVisible();
    expect(within(section).getByText("1 ETH")).toBeVisible();
    expect(within(section).getByTestId("assetItem-USD Coin")).toBeVisible();
    expect(within(section).getByText("5 USDC")).toBeVisible();
  });

  it("leaves out blacklisted tokens", () => {
    renderAccount(ethAccount, { blacklistedTokenIds: [usdcToken.id] });

    const section = screen.getByTestId(ACCOUNT_DETAIL_TEST_IDS.assets);
    expect(within(section).getByTestId("assetItem-Ethereum")).toBeVisible();
    expect(within(section).queryByTestId("assetItem-USD Coin")).toBeNull();
  });

  it("shows empty tokens when empty token accounts are not hidden", () => {
    renderAccount(ethAccount);

    const section = screen.getByTestId(ACCOUNT_DETAIL_TEST_IDS.assets);
    expect(within(section).getByTestId("assetItem-Matic")).toBeVisible();
  });

  it("hides empty tokens when empty token accounts are hidden", () => {
    renderAccount(ethAccount, { hideEmptyTokenAccounts: true });

    const section = screen.getByTestId(ACCOUNT_DETAIL_TEST_IDS.assets);
    expect(within(section).getByTestId("assetItem-USD Coin")).toBeVisible();
    expect(within(section).queryByTestId("assetItem-Matic")).toBeNull();
  });

  it("opens the asset detail of the coin when its row is pressed", async () => {
    const { user } = renderAccount(ethAccount);

    await user.press(await screen.findByTestId("assetItem-Ethereum"));

    expect(await screen.findByTestId("asset-detail-target")).toHaveTextContent(
      `${ScreenName.AssetDetail}|ethereum|Account`,
    );
  });

  it("opens the asset detail of the token when its row is pressed", async () => {
    const { user } = renderAccount(ethAccount);

    await user.press(await screen.findByTestId("assetItem-USD Coin"));

    expect(await screen.findByTestId("asset-detail-target")).toHaveTextContent(
      `${ScreenName.AssetDetail}|${usdcToken.id}|Account`,
    );
  });

  it.each([
    ["Base", baseAccount, "ethereum"],
    ["Asset Hub", assetHubAccount, "polkadot"],
  ])(
    "opens the aggregated asset detail when the coin of a %s account is pressed",
    async (_network, account, aggregatedCurrencyId) => {
      const item = {
        currency: getCryptoCurrencyById(aggregatedCurrencyId),
        accounts: [account],
        networks: [{ currency: account.currency, accounts: [account], amount: 1, countervalue: 1 }],
        metaCurrencyId: aggregatedCurrencyId,
        slug: aggregatedCurrencyId,
      } as unknown as DistributionItem;
      mockUseDistribution.mockReturnValue({
        list: [item],
        bySlug: { [aggregatedCurrencyId]: item },
        isLoading: false,
      });
      const { user } = renderAccount(account);

      await user.press(await screen.findByTestId(`assetItem-${account.currency.name}`));

      expect(await screen.findByTestId("asset-detail-target")).toHaveTextContent(
        `${ScreenName.AssetDetail}|${aggregatedCurrencyId}|Account`,
      );
    },
  );

  it.each([
    ["Algorand", algorandAccount],
    ["Stellar", stellarAccount],
  ])("offers to add an asset on a %s account", (_family, account) => {
    renderAccount(account);

    const section = screen.getByTestId(ACCOUNT_DETAIL_TEST_IDS.assets);
    expect(within(section).getByTestId(ACCOUNT_DETAIL_TEST_IDS.addAsset)).toBeVisible();
    expect(within(section).getByText("Add")).toBeVisible();
  });

  it("offers to add an asset on an XRP account when a token standard is enabled", () => {
    enableXrpTokenStandards(["iou"]);
    renderAccount(xrpAccount);

    const section = screen.getByTestId(ACCOUNT_DETAIL_TEST_IDS.assets);
    expect(within(section).getByTestId(ACCOUNT_DETAIL_TEST_IDS.addAsset)).toBeVisible();
  });

  it("does not offer to add an asset on an XRP account when every token standard is off", () => {
    enableXrpTokenStandards([]);
    renderAccount(xrpAccount);

    const section = screen.getByTestId(ACCOUNT_DETAIL_TEST_IDS.assets);
    expect(within(section).queryByTestId(ACCOUNT_DETAIL_TEST_IDS.addAsset)).toBeNull();
  });

  it("does not offer to add an asset where nothing needs to be added, even with tokens", () => {
    renderAccount(ethAccount);

    const section = screen.getByTestId(ACCOUNT_DETAIL_TEST_IDS.assets);
    expect(within(section).queryByTestId(ACCOUNT_DETAIL_TEST_IDS.addAsset)).toBeNull();
  });

  it("tags a frozen XRPL token", async () => {
    enableXrpTokenStandards(["iou", "mpt"]);
    renderAccount(xrpWithFrozenIou);

    const section = await screen.findByTestId(ACCOUNT_DETAIL_TEST_IDS.assets);
    expect(
      within(section).getByTestId(`assetItem-${XRP_IOU_TOKEN_ACCOUNT.token.name}-tag`),
    ).toHaveTextContent("Frozen");
  });

  it("leaves an unfrozen XRPL token untagged", async () => {
    enableXrpTokenStandards(["iou", "mpt"]);
    renderAccount(xrpWithFrozenIou);

    const section = await screen.findByTestId(ACCOUNT_DETAIL_TEST_IDS.assets);
    expect(
      within(section).getByTestId(`assetItem-${XRP_MPT_TOKEN_ACCOUNT.token.name}`),
    ).toBeVisible();
    expect(
      within(section).queryByTestId(`assetItem-${XRP_MPT_TOKEN_ACCOUNT.token.name}-tag`),
    ).toBeNull();
  });

  it("hides the section when the account has no activity", () => {
    renderAccount(emptyBtcAccount);

    expect(screen.getByTestId(ACCOUNT_DETAIL_TEST_IDS.screen)).toBeVisible();
    expect(screen.queryByTestId(ACCOUNT_DETAIL_TEST_IDS.assets)).toBeNull();
  });
});
