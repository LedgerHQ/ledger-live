import React, { useEffect } from "react";
import { Pressable, Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { render, screen } from "@tests/test-renderer";
import type { BorrowSwapNavigationParams } from "@ledgerhq/live-common/wallet-api/Borrow/types";
import { NavigatorName, ScreenName } from "~/const";
import BorrowLiveAppNavigator from "../BorrowLiveAppNavigator";

const baseNavigate = jest.fn();
const mockWrapperMounted = jest.fn();

jest.mock("@react-navigation/native", () => {
  const actual = jest.requireActual("@react-navigation/native");
  return {
    ...actual,
    useNavigation: () => ({ navigate: baseNavigate }),
  };
});

jest.mock("LLM/features/Borrow", () => ({
  BorrowLiveAppWrapper: ({
    entryParams,
    onNativeGoBack,
    onWalletApiGoToSwap,
  }: {
    entryParams?: Record<string, unknown>;
    onNativeGoBack?: () => void;
    onWalletApiGoToSwap?: (params: BorrowSwapNavigationParams) => void;
  }) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useEffect(() => mockWrapperMounted(), []);
    return (
      <>
        <Text testID="borrow-live-app-wrapper">Borrow Live App</Text>
        <Text testID="borrow-entry-params">{JSON.stringify(entryParams ?? {})}</Text>
        <Pressable testID="native-go-back" onPress={() => onNativeGoBack?.()}>
          <Text>Native go back</Text>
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

const readEntryParams = () =>
  JSON.parse(String(screen.getByTestId("borrow-entry-params").props.children));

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

  it("passes the deposit route params to the live app wrapper", () => {
    renderFromDeeplink({
      source: "deeplink",
      intent: "deposit",
      collateralCurrencyId: "ethereum/erc20/wrapped_bitcoin",
    });

    expect(readEntryParams()).toEqual({
      source: "deeplink",
      intent: "deposit",
      collateralCurrencyId: "ethereum/erc20/wrapped_bitcoin",
    });
  });

  it("clears the deposit params when native back has no previous screen", async () => {
    const { user } = renderFromDeeplink({
      source: "deeplink",
      intent: "deposit",
      collateralCurrencyId: "ethereum/erc20/wrapped_bitcoin",
    });

    await user.press(screen.getByTestId("native-go-back"));

    expect(readEntryParams()).not.toHaveProperty("intent");
    expect(readEntryParams()).not.toHaveProperty("collateralCurrencyId");
    expect(readEntryParams()).not.toHaveProperty("source");
  });

  it("restarts the live app wrapper when the opening changes", async () => {
    const { user } = renderFromDeeplink({
      source: "deeplink",
      intent: "deposit",
      openId: "1",
    });
    expect(mockWrapperMounted).toHaveBeenCalledTimes(1);

    await user.press(screen.getByTestId("native-go-back"));

    expect(mockWrapperMounted).toHaveBeenCalledTimes(2);
  });
});
