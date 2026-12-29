import { renderHook } from "@tests/test-renderer";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { NavigatorName, ScreenName } from "~/const";
import { useAnimateExitAfterExecutor } from "./useAnimateExitAfterExecutor";

const route = (screen: string, params: object) => ({
  key: "add-accounts",
  name: NavigatorName.AddAccounts,
  params: { screen, params },
});

const createNavigation = () => ({
  addListener: jest.fn((_event: "transitionEnd", _listener: () => void) => jest.fn()),
  setOptions: jest.fn(),
});

describe("useAnimateExitAfterExecutor", () => {
  it("animates again once the screen that replaced the executor has appeared", () => {
    const navigation = createNavigation();
    const replacing = route(ScreenName.AddAccountsWarning, {
      addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
    });

    renderHook(() => useAnimateExitAfterExecutor(navigation, replacing));
    expect(navigation.setOptions).not.toHaveBeenCalled();
    navigation.addListener.mock.calls[0][1]();

    expect(navigation.setOptions).toHaveBeenCalledWith({ animation: "default" });
  });

  it("leaves the other add account routes alone", () => {
    const navigation = createNavigation();
    const legacy = route(ScreenName.AddAccountsWarning, {});

    renderHook(() => useAnimateExitAfterExecutor(navigation, legacy));

    expect(navigation.addListener).not.toHaveBeenCalled();
  });
});
