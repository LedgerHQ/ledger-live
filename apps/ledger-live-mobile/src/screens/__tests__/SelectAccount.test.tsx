import React from "react";
import BigNumber from "bignumber.js";
import { View, Pressable, Text } from "react-native";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { render, screen } from "@tests/test-renderer";
import SelectAccount from "../SelectAccount";
import type { State } from "~/reducers/types";
import { ScreenName } from "~/const";
import { getCustomSendFlow } from "~/screens/SendFunds/utils/customSendFlow";
import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";
import {
  XRP_ACCOUNT,
  XRP_IOU_TOKEN_ACCOUNT,
  makeFrozenTokenAccount,
} from "~/families/xrp/__mocks__/account.mock";

jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => {
  const { defaultIsAccountEmpty } = jest.requireActual(
    "@ledgerhq/live-common/bridge/defaultBridgeExtensions",
  );
  return {
    useAccountBridge: jest.fn(),
    useAccountBridgeOrNull: jest.fn(),
    useAccountBridgeMany: jest.fn((accounts: Account[]) =>
      accounts.map(() => ({ isAccountEmpty: defaultIsAccountEmpty })),
    ),
  };
});

jest.mock("~/components/AccountSelector", () => {
  return function MockAccountSelector({
    list,
    onSelectAccount,
  }: {
    list: AccountLike[];
    onSelectAccount: (a: AccountLike) => void;
  }) {
    return (
      <View testID="account-selector">
        {list.map(a => (
          <Pressable key={a.id} testID={`account-${a.id}`} onPress={() => onSelectAccount(a)}>
            <Text>{a.id}</Text>
          </Pressable>
        ))}
      </View>
    );
  };
});

jest.mock("@ledgerhq/live-common/families/xrp/config", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
  getXrpEnabledTokenStandards: jest.fn(),
}));

jest.mock("~/screens/SendFunds/utils/customSendFlow", () => ({
  getCustomSendFlow: jest.fn(() => null),
}));

jest.mock("LLM/features/Send/hooks/useNewSendFlowFeature", () => ({
  useNewSendFlowFeature: () => ({
    isEnabledForFamily: () => false,
    getFamilyFromAccount: () => "ethereum",
    getCurrencyIdFromAccount: () => "ethereum",
  }),
}));

const ethereum = getCryptoCurrencyById("ethereum");
const hypercore = getCryptoCurrencyById("hypercore");
const polygon = getCryptoCurrencyById("polygon");
const usdc = { parentCurrencyId: ethereum.id } as unknown as TokenCurrency;
const usdtEth = {
  id: "ethereum/erc20/usdt",
  parentCurrencyId: ethereum.id,
} as unknown as TokenCurrency;
const usdtPoly = {
  id: "polygon/erc20/usdt",
  parentCurrencyId: polygon.id,
} as unknown as TokenCurrency;

const EMPTY_ETH = genAccount("sa-empty-eth", {
  currency: ethereum,
  operationsSize: 0,
  subAccountsCount: 0,
});
const FUNDED_ETH = genAccount("sa-funded-eth", {
  currency: ethereum,
  operationsSize: 5,
  subAccountsCount: 0,
});
const FUNDED_TOKEN = genTokenAccount(0, FUNDED_ETH, usdc);

const ETH_PARENT = genAccount("sa-eth-parent", {
  currency: ethereum,
  operationsSize: 5,
  subAccountsCount: 0,
});
const POLY_PARENT = genAccount("sa-poly-parent", {
  currency: polygon,
  operationsSize: 5,
  subAccountsCount: 0,
});
const USDT_ETH = genTokenAccount(0, ETH_PARENT, usdtEth);
const USDT_POLY = genTokenAccount(0, POLY_PARENT, usdtPoly);

function makeRoute(params: Record<string, unknown> = {}) {
  return {
    key: "SendCoin-key",
    name: "SendCoin" as const,
    params: { category: "test", ...params },
  };
}

function makeNavigation() {
  return {
    navigate: jest.fn(),
    addListener: jest.fn(() => jest.fn()),
    setOptions: jest.fn(),
    getParent: jest.fn(),
    goBack: jest.fn(),
    setParams: jest.fn(),
    dispatch: jest.fn(),
  };
}

const withAccounts =
  (accounts: Account[]) =>
  (state: State): State => ({
    ...state,
    accounts: { active: accounts },
  });

describe("SelectAccount — notEmptyAccounts filter via bridge", () => {
  it("filters out accounts whose bridge reports empty when notEmptyAccounts is true", () => {
    render(
      <SelectAccount
        // oxlint-disable-next-line typescript/no-explicit-any
        navigation={makeNavigation() as any}
        // oxlint-disable-next-line typescript/no-explicit-any
        route={makeRoute({ notEmptyAccounts: true }) as any}
      />,
      { overrideInitialState: withAccounts([EMPTY_ETH, FUNDED_ETH]) },
    );

    expect(screen.queryByTestId(`account-${EMPTY_ETH.id}`)).toBeNull();
    expect(screen.queryByTestId(`account-${FUNDED_ETH.id}`)).not.toBeNull();
  });

  it("keeps all accounts when notEmptyAccounts is not set", () => {
    render(
      <SelectAccount
        // oxlint-disable-next-line typescript/no-explicit-any
        navigation={makeNavigation() as any}
        // oxlint-disable-next-line typescript/no-explicit-any
        route={makeRoute() as any}
      />,
      { overrideInitialState: withAccounts([EMPTY_ETH, FUNDED_ETH]) },
    );

    expect(screen.queryByTestId(`account-${EMPTY_ETH.id}`)).not.toBeNull();
    expect(screen.queryByTestId(`account-${FUNDED_ETH.id}`)).not.toBeNull();
  });

  it("resolves a TokenAccount's bridge via its parent Account when filtering", () => {
    render(
      <SelectAccount
        // oxlint-disable-next-line typescript/no-explicit-any
        navigation={makeNavigation() as any}
        // oxlint-disable-next-line typescript/no-explicit-any
        route={makeRoute({ notEmptyAccounts: true }) as any}
      />,
      { overrideInitialState: withAccounts([{ ...FUNDED_ETH, subAccounts: [FUNDED_TOKEN] }]) },
    );

    expect(screen.queryByTestId(`account-${FUNDED_ETH.id}`)).not.toBeNull();
    expect(screen.queryByTestId(`account-${FUNDED_TOKEN.id}`)).not.toBeNull();
  });
});

describe("SelectAccount — families without transfer support", () => {
  it("hides an account whose family cannot send, in the send flow (hypercore)", () => {
    const HYPERCORE = genAccount("sa-hypercore", {
      currency: hypercore,
      operationsSize: 5,
      subAccountsCount: 0,
    });

    render(
      <SelectAccount
        // oxlint-disable-next-line typescript/no-explicit-any
        navigation={makeNavigation() as any}
        // oxlint-disable-next-line typescript/no-explicit-any
        route={makeRoute({ next: ScreenName.SendSelectRecipient }) as any}
      />,
      { overrideInitialState: withAccounts([FUNDED_ETH, HYPERCORE]) },
    );

    expect(screen.queryByTestId(`account-${HYPERCORE.id}`)).toBeNull();
    expect(screen.queryByTestId(`account-${FUNDED_ETH.id}`)).not.toBeNull();
  });

  describe("a frozen XRPL token", () => {
    const FROZEN_IOU = makeFrozenTokenAccount(XRP_IOU_TOKEN_ACCOUNT);
    const XRP_WITH_FROZEN_IOU: Account = { ...XRP_ACCOUNT, subAccounts: [FROZEN_IOU] };

    beforeEach(() => {
      jest.mocked(getXrpEnabledTokenStandards).mockReturnValue(["iou", "mpt"]);
    });

    it("is hidden in the send flow", () => {
      render(
        <SelectAccount
          // oxlint-disable-next-line typescript/no-explicit-any
          navigation={makeNavigation() as any}
          // oxlint-disable-next-line typescript/no-explicit-any
          route={makeRoute({ next: ScreenName.SendSelectRecipient }) as any}
        />,
        { overrideInitialState: withAccounts([XRP_WITH_FROZEN_IOU]) },
      );

      expect(screen.queryByTestId(`account-${FROZEN_IOU.id}`)).toBeNull();
      expect(screen.queryByTestId(`account-${XRP_ACCOUNT.id}`)).not.toBeNull();
    });

    it("is shown in the receive flow", () => {
      render(
        <SelectAccount
          // oxlint-disable-next-line typescript/no-explicit-any
          navigation={makeNavigation() as any}
          // oxlint-disable-next-line typescript/no-explicit-any
          route={makeRoute({ next: ScreenName.ReceiveConfirmation }) as any}
        />,
        { overrideInitialState: withAccounts([XRP_WITH_FROZEN_IOU]) },
      );

      expect(screen.queryByTestId(`account-${FROZEN_IOU.id}`)).not.toBeNull();
    });
  });
});

describe("SelectAccount — currencyIds multi-network filter", () => {
  it("keeps only accounts matching one of the currencyIds, across networks", () => {
    render(
      <SelectAccount
        // oxlint-disable-next-line typescript/no-explicit-any
        navigation={makeNavigation() as any}
        // oxlint-disable-next-line typescript/no-explicit-any
        route={makeRoute({ currencyIds: [usdtEth.id, usdtPoly.id] }) as any}
      />,
      {
        overrideInitialState: withAccounts([
          { ...ETH_PARENT, subAccounts: [USDT_ETH] },
          { ...POLY_PARENT, subAccounts: [USDT_POLY] },
        ]),
      },
    );

    expect(screen.getByTestId(`account-${USDT_ETH.id}`)).toBeVisible();
    expect(screen.getByTestId(`account-${USDT_POLY.id}`)).toBeVisible();
    expect(screen.queryByTestId(`account-${ETH_PARENT.id}`)).toBeNull();
    expect(screen.queryByTestId(`account-${POLY_PARENT.id}`)).toBeNull();
  });

  it("still filters empty token accounts via their parent bridge when notEmptyAccounts is set", () => {
    const EMPTY_USDT_POLY = {
      ...USDT_POLY,
      operations: [],
      operationsCount: 0,
      balance: new BigNumber(0),
      spendableBalance: new BigNumber(0),
    };

    render(
      <SelectAccount
        // oxlint-disable-next-line typescript/no-explicit-any
        navigation={makeNavigation() as any}
        // oxlint-disable-next-line typescript/no-explicit-any
        route={makeRoute({ currencyIds: [usdtEth.id, usdtPoly.id], notEmptyAccounts: true }) as any}
      />,
      {
        overrideInitialState: withAccounts([
          { ...ETH_PARENT, subAccounts: [USDT_ETH] },
          { ...POLY_PARENT, subAccounts: [EMPTY_USDT_POLY] },
        ]),
      },
    );

    expect(screen.getByTestId(`account-${USDT_ETH.id}`)).toBeVisible();
    expect(screen.queryByTestId(`account-${EMPTY_USDT_POLY.id}`)).toBeNull();
  });
});

const mockGetCustomSendFlow = jest.mocked(getCustomSendFlow);

describe("SelectAccount — custom send flow navigation", () => {
  afterEach(() => {
    mockGetCustomSendFlow.mockReturnValue(null);
  });

  it("calls navigateToInitialScreen when the family has a custom flow", async () => {
    const mockNavigateToInitialScreen = jest.fn();
    mockGetCustomSendFlow.mockReturnValue({
      screens: [],
      navigateToInitialScreen: mockNavigateToInitialScreen,
    });

    const navigation = makeNavigation();
    const { user } = render(
      <SelectAccount
        // oxlint-disable-next-line typescript/no-explicit-any
        navigation={navigation as any}
        route={
          // oxlint-disable-next-line typescript/no-explicit-any
          makeRoute({ next: ScreenName.SendSelectRecipient, minBalance: 0 }) as any
        }
      />,
      { overrideInitialState: withAccounts([FUNDED_ETH]) },
    );

    await user.press(screen.getByTestId(`account-${FUNDED_ETH.id}`));

    expect(mockNavigateToInitialScreen).toHaveBeenCalledWith(
      expect.objectContaining({ account: FUNDED_ETH }),
    );
    expect(navigation.navigate).not.toHaveBeenCalled();
  });

  it("falls through to default navigation when no custom flow exists", async () => {
    const navigation = makeNavigation();
    const { user } = render(
      <SelectAccount
        // oxlint-disable-next-line typescript/no-explicit-any
        navigation={navigation as any}
        route={
          // oxlint-disable-next-line typescript/no-explicit-any
          makeRoute({ next: ScreenName.SendSelectRecipient, minBalance: 0 }) as any
        }
      />,
      { overrideInitialState: withAccounts([FUNDED_ETH]) },
    );

    await user.press(screen.getByTestId(`account-${FUNDED_ETH.id}`));

    expect(navigation.navigate).toHaveBeenCalledWith(
      ScreenName.SendSelectRecipient,
      expect.objectContaining({ accountId: FUNDED_ETH.id }),
    );
  });
});
