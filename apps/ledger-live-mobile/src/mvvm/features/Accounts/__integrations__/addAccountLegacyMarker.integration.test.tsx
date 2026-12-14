import React from "react";
import { Text } from "react-native";
import type { InitialState } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { track } from "@shared/analytics";
import { render, screen, waitFor, withReadOnlyDisabled } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import AddAccountsNavigator from "LLM/features/Accounts/Navigator";
import { LEGACY_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";

const HOME = "AddAccountMarkerTestHome";
const Stack = createNativeStackNavigator();

function Harness() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name={HOME}>{() => <Text>Home</Text>}</Stack.Screen>
      <Stack.Screen name={NavigatorName.AddAccounts} component={AddAccountsNavigator} />
    </Stack.Navigator>
  );
}

const noAssociatedAccountsState: InitialState = {
  index: 1,
  routes: [
    { name: HOME },
    {
      name: NavigatorName.AddAccounts,
      state: {
        routes: [
          {
            name: ScreenName.NoAssociatedAccounts,
            params: { CustomNoAssociatedAccounts: () => <Text>Nothing to add</Text> },
          },
        ],
      },
    },
  ],
};

const renderNoAssociatedAccounts = async () => {
  const rendered = render(<Harness />, {
    navigationInitialState: noAssociatedAccountsState,
    overrideInitialState: withReadOnlyDisabled,
  });
  await screen.findByText("Nothing to add");
  return rendered;
};

describe("the legacy Add Account header events", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("marks the header back as the legacy flow", async () => {
    const { user } = await renderNoAssociatedAccounts();

    await user.press(screen.getAllByTestId("navigation-header-back-button")[0]);

    expect(track).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({ button: "Back", addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW }),
    );
  });

  it("marks the header close as the legacy flow", async () => {
    const { user } = await renderNoAssociatedAccounts();

    await user.press(screen.getAllByTestId("NavigationHeaderCloseButton")[0]);
    await user.press(await screen.findByText("Cancel"));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({ button: "Close", addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW }),
      ),
    );
  });
});
