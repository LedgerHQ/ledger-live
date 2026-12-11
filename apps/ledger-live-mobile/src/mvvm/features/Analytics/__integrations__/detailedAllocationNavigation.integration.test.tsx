import React from "react";
import { Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { render, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
import { NavigatorName } from "~/const";
import type { State } from "~/reducers/types";
import AnalyticsNavigator from "../Navigator";
import { createMockAccount, mockBitcoinCurrency, mockEthereumCurrency } from "./shared";

jest.mock("@ledgerhq/lumen-ui-rnative/visualization", () =>
  jest.requireActual("./mockLumenVisualization").createLumenVisualizationMock(),
);

jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: jest.fn(),
  useAccountBridgeOrNull: jest.fn(),
  useAccountBridgeMany: jest.fn((accounts: unknown[]) =>
    accounts.map(() => ({ isAccountEmpty: () => false })),
  ),
}));

const AssetDetailStub = ({
  route,
}: {
  route: { params?: { params?: { currencyId?: string } } };
}) => <Text testID="asset-detail-stub">{route.params?.params?.currencyId}</Text>;

const Root = createNativeStackNavigator();

const RealNavigationWrapper = () => (
  <Root.Navigator screenOptions={{ headerShown: false }}>
    <Root.Screen name={NavigatorName.Analytics} component={AnalyticsNavigator} />
    <Root.Screen name={NavigatorName.AssetDetail} component={AssetDetailStub} />
  </Root.Navigator>
);

const mockState = (state: State): State =>
  withFlagOverrides({ lwmAssetAllocationRevamp: { enabled: true } })({
    ...state,
    accounts: {
      ...state.accounts,
      active: [
        createMockAccount(mockBitcoinCurrency, "btc-1"),
        createMockAccount(mockEthereumCurrency, "eth-1"),
      ],
    },
    settingsCurrency: { counterValue: "USD" },
  });

describe("DetailedAllocation navigation with a real navigator", () => {
  it("should land on the asset detail page of the asset selected in the allocation sheet", async () => {
    const { user } = render(<RealNavigationWrapper />, { overrideInitialState: mockState });

    await user.press(await screen.findByText("BTC"));
    await user.press(
      await screen.findByTestId(`detailed-allocation-row-${mockEthereumCurrency.id}`),
    );
    await user.press(screen.getByTestId("detailed-allocation-active-center"));

    await waitFor(() =>
      expect(screen.getByTestId("asset-detail-stub")).toHaveTextContent(mockEthereumCurrency.id),
    );
  });
});
