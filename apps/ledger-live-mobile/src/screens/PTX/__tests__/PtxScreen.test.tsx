import React from "react";
import { render } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getWalletApiIdFromAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import {
  useRemoteLiveAppContext,
  useRemoteLiveAppManifest,
} from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { ScreenName } from "~/const";
import { PtxScreen } from "../index";

type WebPTXPlayerProps = React.ComponentProps<
  typeof import("~/components/WebPTXPlayer").WebPTXPlayer
>;

const capturedProps: { current: WebPTXPlayerProps | undefined } = { current: undefined };
const mockGoBack = jest.fn();
const mockCanGoBack = jest.fn(() => true);

jest.mock("~/components/WebPTXPlayer", () => ({
  WebPTXPlayer: (props: WebPTXPlayerProps) => {
    capturedProps.current = props;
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

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ goBack: mockGoBack, canGoBack: mockCanGoBack }),
}));

jest.mock("LLM/storage", () => ({ delete: jest.fn() }));

jest.mock("@ledgerhq/live-common/hooks/useInternalAppIds", () => ({
  useInternalAppIds: jest.fn(() => []),
}));

jest.mock("@ledgerhq/live-common/hooks/useShowProviderLoadingTransition", () => ({
  useProviderInterstitalEnabled: jest.fn(() => false),
}));

const STUB_MANIFEST: LiveAppManifest = {
  id: "buy-test",
  name: "Buy Test",
  url: "https://buy.test",
  homepageUrl: "https://buy.test",
  platforms: ["ios", "android"],
  apiVersion: "2.0.0",
  manifestVersion: "2",
  branch: "stable",
  permissions: [],
  domains: [],
  categories: [],
  currencies: "*",
  visibility: "complete",
  content: {
    shortDescription: { en: "test" },
    description: { en: "test" },
  },
};

const makeProps = (params: Record<string, unknown> = {}, path?: string) =>
  ({
    navigation: {} as never,
    route: {
      key: "buy",
      name: ScreenName.ExchangeBuy,
      params: { platform: "buy-test", ...params },
      path,
    },
  }) as unknown as React.ComponentProps<typeof PtxScreen>;

describe("PtxScreen — onAccountRequestCancel wiring", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    capturedProps.current = undefined;
    jest.mocked(useLocalLiveAppManifest).mockReturnValue(undefined);
    jest.mocked(useRemoteLiveAppManifest).mockReturnValue(STUB_MANIFEST);
    jest.mocked(useRemoteLiveAppContext).mockReturnValue({
      state: { isLoading: false },
    } as ReturnType<typeof useRemoteLiveAppContext>);
  });

  it("does not pass cancel callbacks when goBackOnAccountRequestCancel is not set", () => {
    render(<PtxScreen {...makeProps()} />);

    expect(capturedProps.current?.onAccountRequestCancel).toBeUndefined();
    expect(capturedProps.current?.onAccountRequestSuccess).toBeUndefined();
  });

  it("passes cancel callbacks when goBackOnAccountRequestCancel is true", () => {
    render(<PtxScreen {...makeProps({ goBackOnAccountRequestCancel: true })} />);

    expect(capturedProps.current?.onAccountRequestCancel).toBeInstanceOf(Function);
    expect(capturedProps.current?.onAccountRequestSuccess).toBeInstanceOf(Function);
  });

  it("calls navigation.goBack on cancel when goBackOnAccountRequestCancel is true", () => {
    render(<PtxScreen {...makeProps({ goBackOnAccountRequestCancel: true })} />);

    capturedProps.current?.onAccountRequestCancel?.();

    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it("does not call navigation.goBack on cancel after onAccountRequestSuccess fires", () => {
    render(<PtxScreen {...makeProps({ goBackOnAccountRequestCancel: true })} />);

    capturedProps.current?.onAccountRequestSuccess?.();
    capturedProps.current?.onAccountRequestCancel?.();

    expect(mockGoBack).not.toHaveBeenCalled();
  });
});

describe("PtxScreen — live app account input", () => {
  const ethereum = getCryptoCurrencyById("ethereum");
  const parent = genAccount("ptx-parent", { currency: ethereum, subAccountsCount: 0 });
  const tokenAccount = genTokenAccount(0, parent, usdcToken);
  const account = { ...parent, subAccounts: [tokenAccount] };

  const renderWithAccount = (params: Record<string, unknown>, path?: string) => {
    render(<PtxScreen {...makeProps(params, path)} />, {
      overrideInitialState: state => ({
        ...state,
        accounts: { ...state.accounts, active: [account] },
      }),
    });
    return capturedProps.current?.inputs;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    capturedProps.current = undefined;
    jest.mocked(useLocalLiveAppManifest).mockReturnValue(undefined);
    jest.mocked(useRemoteLiveAppManifest).mockReturnValue(STUB_MANIFEST);
    jest.mocked(useRemoteLiveAppContext).mockReturnValue({
      state: { isLoading: false },
    } as ReturnType<typeof useRemoteLiveAppContext>);
  });

  it.each([
    ["a main account", account.id],
    ["a token account", tokenAccount.id],
  ])("passes the Wallet API id of %s", (_, accountId) => {
    const inputs = renderWithAccount({ account: accountId, mode: "onRamp" });

    expect(inputs).toMatchObject({
      account: getWalletApiIdFromAccountId(accountId),
      mode: "onRamp",
    });
  });

  it("passes the Wallet API id when the account comes from a deeplink", () => {
    const inputs = renderWithAccount(
      { account: account.id },
      `buy?account=${account.id}&defaultAccountId=${account.id}`,
    );

    expect(inputs?.account).toBe(getWalletApiIdFromAccountId(account.id));
    expect(inputs).not.toHaveProperty("defaultAccountId");
  });

  it("passes the Wallet API id when the deeplink already names the account by it", () => {
    const walletApiId = getWalletApiIdFromAccountId(tokenAccount.id);

    const inputs = renderWithAccount({ account: walletApiId }, `buy?account=${walletApiId}`);

    expect(inputs?.account).toBe(walletApiId);
  });

  it("does not pass an account that is not found", () => {
    const inputs = renderWithAccount({ account: "unknown-account-id" });

    expect(inputs).not.toHaveProperty("account");
  });

  it("does not pass an account when the manifest is not a Wallet API one", () => {
    jest.mocked(useRemoteLiveAppManifest).mockReturnValue({
      ...STUB_MANIFEST,
      apiVersion: "^1.0.0",
    });

    const inputs = renderWithAccount({ account: account.id });

    expect(inputs).not.toHaveProperty("account");
  });

  it("does not pass the params used by the navigation only", () => {
    const inputs = renderWithAccount({
      defaultAccountId: account.id,
      parentId: account.id,
      returnToPreviousScreenOnClose: true,
      goBackOnAccountRequestCancel: true,
    });

    expect(inputs).not.toHaveProperty("defaultAccountId");
    expect(inputs).not.toHaveProperty("parentId");
    expect(inputs).not.toHaveProperty("returnToPreviousScreenOnClose");
    expect(inputs).not.toHaveProperty("goBackOnAccountRequestCancel");
  });
});
