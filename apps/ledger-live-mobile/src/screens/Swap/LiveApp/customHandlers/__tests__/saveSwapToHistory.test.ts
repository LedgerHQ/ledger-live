import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import {
  getWalletApiIdFromAccountId,
  setWalletApiIdForAccountId,
} from "@ledgerhq/live-common/wallet-api/converters";
import type { AccountLike } from "@ledgerhq/types-live";
import { saveSwapToHistory, type SwapProps } from "../saveSwapToHistory";

const sender = genAccount("swap-sender", { currency: getCryptoCurrencyById("ethereum") });
const bitcoinReceiver = genAccount("swap-receiver", { currency: getCryptoCurrencyById("bitcoin") });
const usdcReceiver = genTokenAccount(0, sender, usdcToken);
const accounts: AccountLike[] = [sender, usdcReceiver, bitcoinReceiver];

async function saveSwapTo(receiver: AccountLike) {
  const dispatch = jest.fn();
  const swap = {
    provider: "changelly",
    fromAccountId: getWalletApiIdFromAccountId(sender.id),
    toAccountId: getWalletApiIdFromAccountId(receiver.id),
    fromAmount: "1",
    toAmount: "2",
    swapId: "swap-1",
  } as SwapProps;

  await saveSwapToHistory(accounts, dispatch)({ params: { swap, transaction_id: "0xhash" } });

  const { updater } = dispatch.mock.calls[0][0].payload;
  return updater(sender).swapHistory.at(-1);
}

describe("saveSwapToHistory", () => {
  beforeEach(() => accounts.forEach(({ id }) => setWalletApiIdForAccountId(id)));

  it("saves no token id for a swap received on a main account", async () => {
    const entry = await saveSwapTo(bitcoinReceiver);

    expect(entry).toMatchObject({ swapId: "swap-1", receiverAccountId: bitcoinReceiver.id });
    expect(entry.tokenId).toBeUndefined();
  });

  it("saves the token id for a swap received on a token account", async () => {
    const entry = await saveSwapTo(usdcReceiver);

    expect(entry).toMatchObject({ receiverAccountId: usdcReceiver.id, tokenId: usdcToken.id });
  });
});
