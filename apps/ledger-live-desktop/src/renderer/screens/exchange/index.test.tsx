import React from "react";
import { MemoryRouter } from "react-router";
import { render } from "tests/testSetup";
import { getWalletApiIdFromAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import WebPTXPlayer from "~/renderer/components/WebPTXPlayer";
import { ETH_ACCOUNT } from "LLD/features/__mocks__/accounts.mock";
import Exchange from "./index";

jest.mock("~/renderer/components/WebPTXPlayer", () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

jest.mock("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index"),
  useLocalLiveAppManifest: jest.fn(),
}));

const renderExchange = (account: string, apiVersion = "^2.0.0") => {
  jest.mocked(useLocalLiveAppManifest).mockReturnValue({
    id: "buy-sell",
    apiVersion,
  } as ReturnType<typeof useLocalLiveAppManifest>);
  const state = { account, mode: "buy" };

  render(
    <MemoryRouter initialEntries={[{ pathname: "/exchange", state }]}>
      <Exchange />
    </MemoryRouter>,
    { skipRouter: true, initialState: { accounts: [ETH_ACCOUNT] } },
  );

  return { state, inputs: jest.mocked(WebPTXPlayer).mock.lastCall?.[0].inputs };
};

describe("Exchange", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should pass the Wallet API account id when the account is found", () => {
    const { inputs, state } = renderExchange(ETH_ACCOUNT.id);

    expect(inputs).toMatchObject({
      account: getWalletApiIdFromAccountId(ETH_ACCOUNT.id),
      mode: "buy",
    });
    expect(state.account).toBe(ETH_ACCOUNT.id);
  });

  it("should not pass an account when it is not found", () => {
    const { inputs } = renderExchange("unknown-account-id");

    expect(inputs).toMatchObject({ mode: "buy" });
    expect(inputs).not.toHaveProperty("account");
  });

  it("should not pass an account when the manifest is not a Wallet API one", () => {
    const { inputs } = renderExchange(ETH_ACCOUNT.id, "^1.0.0");

    expect(inputs).toMatchObject({ mode: "buy" });
    expect(inputs).not.toHaveProperty("account");
  });
});
