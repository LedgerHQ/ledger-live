import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { NavigatorName, ScreenName } from "~/const";
import { getAddAccountsScreenOptions } from "./getAddAccountsScreenOptions";

const route = (screen?: string, focused?: string) => ({
  key: "add-accounts",
  name: NavigatorName.AddAccounts,
  params: screen ? { screen } : undefined,
  ...(focused ? { state: { routes: [{ name: focused }], index: 0 } } : {}),
});

describe("getAddAccountsScreenOptions", () => {
  it("keeps the previous screen visible when the flow opens on the executor", () => {
    const options = getAddAccountsScreenOptions(route(ScreenName.AddAccountOnExecutor));

    expect(options).toMatchObject({
      headerShown: false,
      presentation: "transparentModal",
      contentStyle: { backgroundColor: "transparent" },
    });
  });

  it("keeps the presentation when the flow moves on to another screen", () => {
    const options = getAddAccountsScreenOptions(
      route(ScreenName.AddAccountOnExecutor, ScreenName.AddAccountsWarning),
    );

    expect(options).toMatchObject({ presentation: "transparentModal" });
  });

  it.each([ScreenName.AddAccountsWarning, ScreenName.AddAccountsSuccess])(
    "shows %s at once when it replaces the executor",
    screen => {
      const replacing = route(screen);

      const options = getAddAccountsScreenOptions({
        ...replacing,
        params: { screen, params: { addAccountFlow: NEW_ADD_ACCOUNT_FLOW } },
      });

      expect(options).toEqual({ headerShown: false, animation: "none" });
    },
  );

  it("keeps the regular presentation for the other add account screens", () => {
    expect(getAddAccountsScreenOptions(route(ScreenName.ScanDeviceAccounts))).toEqual({
      headerShown: false,
    });
    expect(getAddAccountsScreenOptions(route())).toEqual({ headerShown: false });
  });
});
