import React from "react";
import { act, render, withFlagOverrides } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import type { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import {
  getWalletApiIdFromAccountId,
  setWalletApiIdForAccountId,
} from "@ledgerhq/live-common/wallet-api/converters";
import type { AccountLike } from "@ledgerhq/types-live";
import SwapWebView from "./SwapWebViewDemo3";

const mockWebviewProps = jest.fn();
jest.mock("~/renderer/components/Web3AppWebview", () => ({
  Web3AppWebview: (props: Record<string, unknown>) => {
    mockWebviewProps(props);
    return null;
  },
}));

const manifest = {
  id: "swap-live-app",
  name: "Swap",
  url: "https://swap.example.com",
} as LiveAppManifest;

const ethereumAccount = genAccount("swap-sender", { currency: getCryptoCurrencyById("ethereum") });
const usdcReceiver = genTokenAccount(0, ethereumAccount, usdcToken);
const sender = { ...ethereumAccount, subAccounts: [usdcReceiver] };
const bitcoinReceiver = genAccount("swap-receiver", { currency: getCryptoCurrencyById("bitcoin") });

async function saveSwapTo(receiver: AccountLike, accounts = [sender, bitcoinReceiver]) {
  const { store } = render(<SwapWebView manifest={manifest} />, {
    initialState: { accounts },
  });
  const customHandlers = mockWebviewProps.mock.calls.at(-1)?.[0].customHandlers;

  await act(() =>
    customHandlers["custom.saveSwapToHistory"]({
      params: {
        swap: {
          provider: "changelly",
          fromAccountId: getWalletApiIdFromAccountId(sender.id),
          toAccountId: getWalletApiIdFromAccountId(receiver.id),
          fromAmount: "1",
          toAmount: "2",
          swapId: "swap-1",
        },
        transaction_id: "0xhash",
      },
    }),
  );

  return store
    .getState()
    .accounts.find(({ id }) => id === sender.id)
    ?.swapHistory.at(-1);
}

describe("SwapWebView device intent inputs", () => {
  it.each([
    { enabledManifestIds: [manifest.id], expected: "true" },
    { enabledManifestIds: ["another-manifest"], expected: "false" },
  ])(
    "should pass exchange enabled=$expected for $enabledManifestIds independently of signing",
    ({ enabledManifestIds, expected }) => {
      render(<SwapWebView manifest={manifest} />, {
        initialState: withFlagOverrides({
          lldWalletApiDeviceIntentExchange: {
            enabled: true,
            params: { variantId: "exchange_a", enabledManifestIds },
          },
        }),
      });

      expect(mockWebviewProps.mock.calls.at(-1)?.[0].inputs).toMatchObject({
        lldWalletApiDeviceIntentExchangeVariant: "exchange_a",
        lldWalletApiDeviceIntentExchangeEnabled: expected,
        lldWalletApiDeviceIntentSignEnabled: "false",
      });
    },
  );
});

describe("SwapWebView custom.saveSwapToHistory", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    [sender, usdcReceiver, bitcoinReceiver].forEach(({ id }) => setWalletApiIdForAccountId(id));
  });

  it("saves no token id for a swap received on a main account", async () => {
    const entry = await saveSwapTo(bitcoinReceiver);

    expect(entry).toMatchObject({ swapId: "swap-1", receiverAccountId: bitcoinReceiver.id });
    expect(entry?.tokenId).toBeUndefined();
  });

  it("saves the token id for a swap received on a token account", async () => {
    const entry = await saveSwapTo(usdcReceiver);

    expect(entry).toMatchObject({ receiverAccountId: usdcReceiver.id, tokenId: usdcToken.id });
  });

  it.each([
    { side: "sending", missing: sender, accounts: [bitcoinReceiver] },
    { side: "receiving", missing: bitcoinReceiver, accounts: [sender] },
  ])("names a missing $side account by its Wallet API id", async ({ missing, accounts }) => {
    await expect(saveSwapTo(bitcoinReceiver, accounts)).rejects.toThrow(
      new Error(`accountId ${getWalletApiIdFromAccountId(missing.id)} unknown`),
    );
  });
});
