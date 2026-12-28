import React from "react";
import { render } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import ExchangeLiveAppNavigator from "../ExchangeLiveAppNavigator";

const capturedParams: { current: Record<string, unknown> | undefined } = { current: undefined };

jest.mock("~/screens/PTX", () => ({
  PtxScreen: ({ route }: { route: { params?: Record<string, unknown> } }) => {
    capturedParams.current = route.params;
    return null;
  },
}));

const renderBuy = (params: Record<string, unknown>) => {
  render(<ExchangeLiveAppNavigator />, {
    navigationInitialState: { routes: [{ name: ScreenName.ExchangeBuy, params }] },
  });
  return capturedParams.current;
};

describe("ExchangeLiveAppNavigator", () => {
  beforeEach(() => {
    capturedParams.current = undefined;
  });

  it("passes the account named by a deeplink", () => {
    expect(renderBuy({ account: "deeplink-account-id" })).toMatchObject({
      account: "deeplink-account-id",
    });
  });

  it("prefers defaultAccountId over the deeplink account", () => {
    expect(
      renderBuy({ account: "deeplink-account-id", defaultAccountId: "default-account-id" }),
    ).toMatchObject({ account: "default-account-id" });
  });
});
