import React from "react";
import { Text } from "react-native";
import type { InitialState } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { track } from "@shared/analytics";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { render, screen, waitFor, withReadOnlyDisabled } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import AddAccountsNavigator from "LLM/features/Accounts/Navigator";
import { LEGACY_ADD_ACCOUNT_FLOW, NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";

jest.mock("@features/flow-account-add", () => ({
  AddAccount: () => {
    const { Text: MockText } = jest.requireActual("react-native");
    return <MockText testID="new-flow">New flow</MockText>;
  },
}));

jest.mock("~/bridge/cache", () => ({
  prepareCurrency: jest.fn().mockResolvedValue(null),
}));

jest.mock("~/components/ModalLock", () => ({ __esModule: true, default: () => null }));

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

function stateAt(screenName: string, params: object): InitialState {
  return {
    index: 1,
    routes: [
      { name: HOME },
      { name: NavigatorName.AddAccounts, state: { routes: [{ name: screenName, params }] } },
    ],
  };
}

describe("the new Add Account header close", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  async function closeFrom(screenName: string, params: object, waitForTestId: string) {
    const { user } = render(<Harness />, {
      navigationInitialState: stateAt(screenName, params),
      overrideInitialState: withReadOnlyDisabled,
    });
    await screen.findByTestId(waitForTestId);
    await user.press(screen.getAllByTestId("NavigationHeaderCloseButton")[0]);
    return user;
  }

  it("marks the close of the executor screen as the new flow, once confirmed", async () => {
    const user = await closeFrom(
      ScreenName.AddAccountOnExecutor,
      { currency: getCryptoCurrencyById("bitcoin") },
      "new-flow",
    );
    expect(track).not.toHaveBeenCalledWith("button_clicked", expect.anything());

    await user.press(await screen.findByText("Cancel"));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "Close",
        screen: ScreenName.AddAccountOnExecutor,
        addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      }),
    );
  });

  it("keeps the new flow on the screen that replaced the executor", async () => {
    await closeFrom(
      ScreenName.AddAccountsSuccess,
      {
        currency: getCryptoCurrencyById("bitcoin"),
        accountsToAdd: [],
        addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      },
      "added-accounts-list",
    );

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({ button: "Close", addAccountFlow: NEW_ADD_ACCOUNT_FLOW }),
      ),
    );
  });
});
