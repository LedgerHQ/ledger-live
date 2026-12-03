import React, { useEffect } from "react";
import { Pressable, Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { render, screen } from "@tests/test-renderer";
import type { BorrowEntry } from "@features/platform-borrow";
import type { BorrowSwapNavigationParams } from "@ledgerhq/live-common/wallet-api/Borrow/types";
import { NavigatorName, ScreenName } from "~/const";
import BorrowLiveAppNavigator from "../BorrowLiveAppNavigator";

const baseNavigate = jest.fn();
const mockWrapperMounted = jest.fn();

const WBTC = "ethereum/erc20/wrapped_bitcoin";
const USDC = "ethereum/erc20/usd__coin";

jest.mock("@react-navigation/native", () => {
  const actual = jest.requireActual("@react-navigation/native");
  return {
    ...actual,
    useNavigation: () => ({ navigate: baseNavigate }),
  };
});

jest.mock("LLM/features/Borrow", () => ({
  BorrowLiveAppWrapper: ({
    entry,
    action,
    onNativeGoBack,
    onWalletApiGoBack,
    onWalletApiGoToSwap,
  }: {
    entry?: BorrowEntry;
    action?: string;
    onNativeGoBack?: () => void;
    onWalletApiGoBack?: () => void;
    onWalletApiGoToSwap?: (params: BorrowSwapNavigationParams) => void;
  }) => {
    const navigation = jest.requireActual("@react-navigation/native").useNavigation();
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useEffect(() => mockWrapperMounted(), []);
    return (
      <>
        <Text testID="borrow-live-app-wrapper">Borrow Live App</Text>
        <Text testID="borrow-entry">{JSON.stringify(entry ?? {})}</Text>
        <Text testID="borrow-action">{action ?? "none"}</Text>
        <Pressable testID="native-go-back" onPress={() => onNativeGoBack?.()}>
          <Text>Native go back</Text>
        </Pressable>
        <Pressable testID="wallet-api-go-back" onPress={() => onWalletApiGoBack?.()}>
          <Text>Wallet API go back</Text>
        </Pressable>
        <Pressable
          testID="plain-link"
          onPress={() =>
            navigation.navigate(NavigatorName.Borrow, {
              screen: ScreenName.Borrow,
              params: { source: "deeplink" },
            })
          }
        >
          <Text>Plain link</Text>
        </Pressable>
        <Pressable
          testID="deposit-link"
          onPress={() =>
            navigation.navigate(NavigatorName.Borrow, {
              screen: ScreenName.Borrow,
              params: {
                source: "deeplink",
                intent: "deposit",
                loanCurrencyId: USDC,
                openId: "next-opening",
              },
            })
          }
        >
          <Text>Deposit link</Text>
        </Pressable>
        <Pressable
          testID="go-to-swap"
          onPress={() =>
            onWalletApiGoToSwap?.({
              fromCurrencyId: "ethereum",
              toCurrencyId: "bitcoin",
              amountFrom: "1",
              affiliate: "borrow-app",
            })
          }
        >
          <Text>Go to swap</Text>
        </Pressable>
      </>
    );
  },
}));

const expectedSwapParams = {
  fromCurrencyId: "ethereum",
  toCurrencyId: "bitcoin",
  amountFrom: "1",
  affiliate: "borrow-app",
  fromPath: ScreenName.Borrow,
};

const depositParams = {
  source: "deeplink",
  intent: "deposit",
  collateralCurrencyId: WBTC,
  openId: "first-opening",
};

const RootStack = createNativeStackNavigator();

const renderFromDeeplink = (params: Record<string, string>) =>
  render(
    <RootStack.Navigator>
      <RootStack.Screen
        name={NavigatorName.Borrow}
        component={BorrowLiveAppNavigator}
        initialParams={{ screen: ScreenName.Borrow, params }}
      />
    </RootStack.Navigator>,
  );

const readEntry = () => JSON.parse(String(screen.getByTestId("borrow-entry").props.children));

describe("BorrowLiveAppNavigator", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the borrow live app wrapper screen", () => {
    render(<BorrowLiveAppNavigator />);

    expect(screen.getByTestId("borrow-live-app-wrapper")).toBeOnTheScreen();
  });

  it("routes go-to-swap through the Main navigator", async () => {
    const { user } = render(<BorrowLiveAppNavigator />);

    await user.press(screen.getByTestId("go-to-swap"));

    expect(baseNavigate).toHaveBeenCalledWith(
      NavigatorName.Main,
      {
        screen: NavigatorName.Swap,
        params: {
          screen: ScreenName.SwapTab,
          params: expectedSwapParams,
        },
      },
      { pop: true },
    );
  });

  it("passes the deposit entry of the route params to the live app wrapper", () => {
    renderFromDeeplink(depositParams);

    expect(readEntry()).toEqual({
      source: "deeplink",
      intent: "deposit",
      collateralCurrencyId: WBTC,
    });
  });

  it("restarts the live app at its root when native back has no previous screen", async () => {
    const { user } = renderFromDeeplink(depositParams);

    await user.press(screen.getByTestId("native-go-back"));

    expect(mockWrapperMounted).toHaveBeenCalledTimes(2);
    expect(readEntry()).toEqual({});
  });

  it("restarts the live app at its root for a session opened without openId", async () => {
    const { user } = renderFromDeeplink({});

    await user.press(screen.getByTestId("native-go-back"));

    expect(mockWrapperMounted).toHaveBeenCalledTimes(2);
  });

  it("keeps the open session when a plain link follows a deposit entry", async () => {
    const { user } = renderFromDeeplink(depositParams);

    await user.press(screen.getByTestId("plain-link"));

    expect(mockWrapperMounted).toHaveBeenCalledTimes(1);
    expect(readEntry()).toEqual(expect.objectContaining({ collateralCurrencyId: WBTC }));
  });

  it("restarts the live app with the entry of a new deposit link", async () => {
    const { user } = renderFromDeeplink(depositParams);

    await user.press(screen.getByTestId("deposit-link"));

    expect(mockWrapperMounted).toHaveBeenCalledTimes(2);
    expect(readEntry()).toEqual({ source: "deeplink", intent: "deposit", loanCurrencyId: USDC });
  });

  it("keeps the open session when the live app asks to go back", async () => {
    const { user } = renderFromDeeplink(depositParams);

    await user.press(screen.getByTestId("wallet-api-go-back"));

    expect(mockWrapperMounted).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("borrow-action").props.children).toBe("go-back");
  });
});
