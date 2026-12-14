import React from "react";
import { Text, TouchableOpacity } from "react-native";
import { useRoute } from "@react-navigation/native";
import { screen, render } from "@tests/test-renderer";
import { TrackScreen } from "@shared/analytics-react";
import NoAccountsAddedScreen from "../NoAccountsAddedScreen";
import { aleoCurrency } from "../../__mocks__/currency.mock";
import { LEGACY_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useRoute: jest.fn(),
}));

jest.mock("LLM/components/CloseWithConfirmation", () => {
  return function MockCloseWithConfirmation({
    onClose,
    buttonText,
  }: {
    onClose?: () => void;
    buttonText?: string;
  }) {
    return (
      <TouchableOpacity testID="close-button" onPress={onClose}>
        <Text>{buttonText}</Text>
      </TouchableOpacity>
    );
  };
});

const mockedTrackScreen = jest.mocked(TrackScreen);
const mockUseRoute = jest.mocked(useRoute);

const makeMockRoute = (overrides: { onCloseNavigation?: () => void } = {}) => ({
  params: {
    currency: aleoCurrency,
    device: { deviceId: "device-1", modelId: "nanoX", wired: false },
    context: undefined,
    onCloseNavigation: overrides.onCloseNavigation,
  },
});

const renderScreen = (routeOverrides: { onCloseNavigation?: () => void } = {}) => {
  mockUseRoute.mockReturnValue(makeMockRoute(routeOverrides) as never);
  return render(<NoAccountsAddedScreen />);
};

describe("NoAccountsAddedScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("tracks the screen with the AleoAddAccountFlow category and 'No accounts added' name", () => {
    renderScreen();
    const [props] = mockedTrackScreen.mock.calls[0] ?? [];
    expect(props?.category).toBe("AleoAddAccountFlow");
    expect(props?.name).toBe("No accounts added");
    expect(props?.addAccountFlow).toBe(LEGACY_ADD_ACCOUNT_FLOW);
  });

  it("renders the title with the currency name interpolated", () => {
    renderScreen();
    expect(screen.getByText("No Aleo accounts were added")).toBeOnTheScreen();
  });

  it("renders the description", () => {
    renderScreen();
    expect(
      screen.getByText(
        "You haven't shared view keys for any of the selected accounts. View keys are required to display your private balance in Ledger Wallet.",
      ),
    ).toBeOnTheScreen();
  });

  it("renders the close button with the ctaClose translation", () => {
    renderScreen();
    expect(screen.getByText("Close")).toBeOnTheScreen();
  });

  it("calls onCloseNavigation when provided", async () => {
    const onCloseNavigation = jest.fn();
    const { user } = renderScreen({ onCloseNavigation });

    await user.press(screen.getByTestId("close-button"));

    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
  });

  it("does nothing when onCloseNavigation is not provided", async () => {
    const { user } = renderScreen();

    await expect(user.press(screen.getByTestId("close-button"))).resolves.not.toThrow();
  });
});
