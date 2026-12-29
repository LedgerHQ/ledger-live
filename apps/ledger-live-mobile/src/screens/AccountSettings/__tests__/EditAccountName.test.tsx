import { render } from "@tests/test-renderer";
import React from "react";
import EditAccountName from "../EditAccountName";
import { ScreenName } from "~/const";
import { AccountSettingsNavigatorParamList } from "~/components/RootNavigator/types/AccountSettingsNavigator";
import { RouteProp } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/live-common/mock/account";
import { parseAnyAccountId, type AnyAccountId } from "@domain/entity-account";

const onAccountNameChange = jest.fn();

const mockedNavigation = {
  replace: jest.fn(),
  push: jest.fn(),
  pop: jest.fn(),
  popTo: jest.fn(),
  popToTop: jest.fn(),
  goBack: jest.fn(),
  navigate: jest.fn(),
  reset: jest.fn(),
  setParams: jest.fn(),
  dispatch: jest.fn(),
  isFocused: jest.fn(),
  canGoBack: jest.fn(),
  getId: jest.fn(),
  getParent: jest.fn(),
  getState: jest.fn(),
  addListener: jest.fn(),
  removeListener: jest.fn(),
  setOptions: jest.fn(),
  preload: jest.fn(),
  navigateDeprecated: jest.fn(),
  replaceParams: jest.fn(),
};

const genAcc = {
  ...genAccount("Acc1", { currency: getCryptoCurrencyById("bitcoin") }),
  index: 0,
};

const mockedRoute: RouteProp<AccountSettingsNavigatorParamList, ScreenName.EditAccountName> = {
  key: "EditAccountName",
  name: ScreenName.EditAccountName,
  params: { accountId: genAcc.id },
};

const Stack = createNativeStackNavigator<
  BaseNavigatorStackParamList & AccountSettingsNavigatorParamList
>();

function EditAccountNameNavigator({ useAccount = false }: { useAccount?: boolean }) {
  const routeParams = useAccount
    ? { accountId: undefined, account: genAcc, onAccountNameChange }
    : { accountId: genAcc.id };

  return (
    <Stack.Navigator initialRouteName={ScreenName.EditAccountName}>
      <Stack.Screen name={ScreenName.EditAccountName}>
        {() => (
          <EditAccountName
            navigation={mockedNavigation}
            route={{ ...mockedRoute, params: routeParams }}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

const renderWithState = (useAccount = false) =>
  render(<EditAccountNameNavigator useAccount={useAccount} />, {
    overrideInitialState: state => ({
      ...state,
      accounts: { active: [genAcc] },
      wallet: { ...state.wallet, accountNames: new Map<AnyAccountId, string>() },
    }),
  });

describe("EditAccountName", () => {
  test("renders correctly with initial state", () => {
    const { getByTestId } = renderWithState();
    expect(getByTestId("account-rename-text-input").props.value).toBe("Bitcoin 1");
    expect(getByTestId("account-rename-apply")).toBeDefined();
  });

  test("updates account name on text input change", async () => {
    const newName = "New Account Name";
    const { getByTestId, user } = renderWithState();
    const input = getByTestId("account-rename-text-input");
    await user.clear(input);
    await user.type(input, newName);
    expect(getByTestId("account-rename-text-input").props.value).toBe(newName);
  });

  test("dispatches actions and navigates back on valid name submission from AccountPage", async () => {
    const updatedName = "Updated Account Name";
    const { getByTestId, user, store } = renderWithState();
    await user.clear(getByTestId("account-rename-text-input"));
    await user.type(getByTestId("account-rename-text-input"), updatedName);
    await user.press(getByTestId("account-rename-apply"));

    expect(store.getState().wallet.accountNames.get(parseAnyAccountId(genAcc.id))).toEqual(
      updatedName,
    );

    expect(mockedNavigation.goBack).toHaveBeenCalled();
  });

  test("calls onAccountNameChange and navigates back on submission from AddAccount", async () => {
    const updatedName = "Updated Account Name Bis";
    const { getByTestId, user } = renderWithState(true);
    await user.clear(getByTestId("account-rename-text-input"));
    await user.type(getByTestId("account-rename-text-input"), updatedName);
    await user.press(getByTestId("account-rename-apply"));

    expect(onAccountNameChange).toHaveBeenCalledWith(updatedName, genAcc);
    expect(mockedNavigation.goBack).toHaveBeenCalled();
  });

  test("hands the new name back for an account that is not added yet", async () => {
    const onDraftNameChange = jest.fn();
    const { getByTestId, user, store } = render(
      <EditAccountName
        navigation={mockedNavigation}
        route={{ ...mockedRoute, params: { draftName: "Ethereum 1", onDraftNameChange } }}
      />,
    );
    expect(getByTestId("account-rename-text-input").props.value).toBe("Ethereum 1");

    await user.clear(getByTestId("account-rename-text-input"));
    await user.type(getByTestId("account-rename-text-input"), " Savings ");
    await user.press(getByTestId("account-rename-apply"));

    expect(onDraftNameChange).toHaveBeenCalledWith("Savings");
    expect(store.getState().wallet.accountNames.size).toBe(0);
    expect(mockedNavigation.goBack).toHaveBeenCalled();
  });

  test("disables apply button when input is empty", async () => {
    const { getByTestId, user } = renderWithState();
    const input = getByTestId("account-rename-text-input");
    await user.clear(input);
    await user.type(input, " ");
    expect(getByTestId("account-rename-apply").props.accessibilityState.disabled).toBe(true);
  });
});
