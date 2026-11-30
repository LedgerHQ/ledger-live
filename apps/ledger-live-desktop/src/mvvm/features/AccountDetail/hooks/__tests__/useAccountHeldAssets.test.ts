import BigNumber from "bignumber.js";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { accountModelState, accountTarget } from "tests/accountModelState";
import { calTokensHandler } from "tests/handlers/calTokens";
import { HttpResponse, http, server } from "tests/server";
import { renderHook, waitFor } from "tests/testSetup";
import { ACCOUNT_DETAIL_OPERATIONS_QUERY } from "../useAccountReads";
import { useAccountHeldAssets } from "../useAccountHeldAssets";

const ethRoot = genAccount("held-assets-eth", {
  currency: getCryptoCurrencyById("ethereum"),
  subAccountsCount: 0,
});
const usdcAccount = {
  ...genTokenAccount(0, ethRoot, usdcToken),
  balance: new BigNumber(500),
  spendableBalance: new BigNumber(400),
};
const account: Account = {
  ...ethRoot,
  balance: new BigNumber(1000),
  spendableBalance: new BigNumber(1000),
  subAccounts: [usdcAccount],
};

async function renderHeldAssets(blacklistedTokenIds: string[] = []) {
  return renderHook(() => useAccountHeldAssets(accountTarget(account).accountUUID), {
    initialState: {
      ...(await accountModelState([account], { operationsQuery: ACCOUNT_DETAIL_OPERATIONS_QUERY })),
      settings: { blacklistedTokenIds },
    },
  });
}

const assetIds = (assets: ReturnType<typeof useAccountHeldAssets>) =>
  assets?.map(({ account: { assetId } }) => assetId);

describe("useAccountHeldAssets", () => {
  beforeEach(() => {
    server.use(calTokensHandler([usdcToken]));
  });

  it("lists the native coin at once and each token once its currency resolves", async () => {
    const { result } = await renderHeldAssets();

    expect(assetIds(result.current)).toEqual(["ethereum"]);
    await waitFor(() => expect(assetIds(result.current)).toEqual(["ethereum", usdcToken.id]));
  });

  it("gives each asset the balances of the model as numbers", async () => {
    const { result } = await renderHeldAssets();

    await waitFor(() => expect(result.current).toHaveLength(2));
    expect(result.current?.[1]?.account).toEqual({
      assetId: usdcToken.id,
      balance: new BigNumber(500),
      spendableBalance: new BigNumber(400),
    });
  });

  it("leaves out a blacklisted token without looking it up", async () => {
    const lookup = jest.fn(() => HttpResponse.json([]));
    server.use(http.get("*/v1/tokens", lookup));

    const { result } = await renderHeldAssets([usdcToken.id]);
    await new Promise(resolve => setTimeout(resolve, 100));

    expect(assetIds(result.current)).toEqual(["ethereum"]);
    expect(lookup).not.toHaveBeenCalled();
  });

  it("keeps listing the coin when a token cannot be resolved", async () => {
    const lookup = jest.fn(() => HttpResponse.json([]));
    server.use(http.get("*/v1/tokens", lookup));

    const { result } = await renderHeldAssets();

    await waitFor(() => expect(lookup).toHaveBeenCalled());
    expect(assetIds(result.current)).toEqual(["ethereum"]);
  });
});
