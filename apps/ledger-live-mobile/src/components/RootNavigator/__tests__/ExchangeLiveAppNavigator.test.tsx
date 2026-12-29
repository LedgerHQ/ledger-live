import React from "react";
import { render } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getWalletApiIdFromAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import {
  useRemoteLiveAppContext,
  useRemoteLiveAppManifest,
} from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { ScreenName } from "~/const";
import ExchangeLiveAppNavigator from "../ExchangeLiveAppNavigator";

type WebPTXPlayerProps = React.ComponentProps<
  typeof import("~/components/WebPTXPlayer").WebPTXPlayer
>;

const capturedInputs: { current: WebPTXPlayerProps["inputs"] } = { current: undefined };

jest.mock("~/components/WebPTXPlayer", () => ({
  WebPTXPlayer: (props: WebPTXPlayerProps) => {
    capturedInputs.current = props.inputs;
    return null;
  },
}));

jest.mock("@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index", () => ({
  useRemoteLiveAppManifest: jest.fn(),
  useRemoteLiveAppContext: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index", () => ({
  useLocalLiveAppManifest: jest.fn(),
}));

jest.mock("LLM/storage", () => ({ delete: jest.fn() }));

const STUB_MANIFEST = {
  id: "buy-test",
  name: "Buy Test",
  url: "https://buy.test",
  apiVersion: "2.0.0",
  manifestVersion: "2",
  permissions: [],
  domains: [],
} as unknown as LiveAppManifest;

const ethereum = getCryptoCurrencyById("ethereum");
const deeplinkAccount = genAccount("deeplink-account", { currency: ethereum });
const defaultAccount = genAccount("default-account", { currency: ethereum });

const renderBuy = (params: Record<string, unknown>) => {
  render(<ExchangeLiveAppNavigator />, {
    navigationInitialState: { routes: [{ name: ScreenName.ExchangeBuy, params }] },
    overrideInitialState: state => ({
      ...state,
      accounts: { ...state.accounts, active: [deeplinkAccount, defaultAccount] },
    }),
  });
  return capturedInputs.current;
};

describe("ExchangeLiveAppNavigator", () => {
  beforeEach(() => {
    capturedInputs.current = undefined;
    jest.mocked(useLocalLiveAppManifest).mockReturnValue(undefined);
    jest.mocked(useRemoteLiveAppManifest).mockReturnValue(STUB_MANIFEST);
    jest.mocked(useRemoteLiveAppContext).mockReturnValue({
      state: { isLoading: false },
    } as ReturnType<typeof useRemoteLiveAppContext>);
  });

  it("passes the Wallet API id of the account named by a deeplink", () => {
    const inputs = renderBuy({ account: deeplinkAccount.id });

    expect(inputs?.account).toBe(getWalletApiIdFromAccountId(deeplinkAccount.id));
  });

  it("prefers defaultAccountId over the deeplink account", () => {
    const inputs = renderBuy({ account: deeplinkAccount.id, defaultAccountId: defaultAccount.id });

    expect(inputs?.account).toBe(getWalletApiIdFromAccountId(defaultAccount.id));
  });
});
