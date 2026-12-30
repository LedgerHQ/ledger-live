import { makeMultiversXAccount } from "../__mocks__/account.mock";
import accountActions from "../accountActions";
import { NavigatorName, ScreenName } from "~/const";

jest.mock("~/context/Locale", () => ({ Trans: () => null }));

describe("MultiversX accountActions.getMainActions", () => {
  it("should open the delegation flow without a provider list", () => {
    const account = makeMultiversXAccount();

    const [action] = accountActions.getMainActions({ account, parentRoute: {} as never }) ?? [];

    expect(action.navigationParams).toEqual([
      NavigatorName.MultiversXDelegationFlow,
      {
        screen: ScreenName.MultiversXDelegationStarted,
        params: { account, source: {}, skipStartedStep: false },
      },
    ]);
  });
});
