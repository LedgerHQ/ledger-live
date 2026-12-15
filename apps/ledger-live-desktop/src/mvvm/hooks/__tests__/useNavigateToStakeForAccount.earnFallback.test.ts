import BigNumber from "bignumber.js";
import { useLocation } from "react-router";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getWalletApiIdFromAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import { act, renderHook, withFlagOverrides } from "tests/testSetup";
import { useNavigateToStakeForAccount } from "../useNavigateToStakeForAccount";

describe("useNavigateToStakeForAccount without a staking route", () => {
  it("should keep the account in the Earn deposit when stakePrograms lists no route", () => {
    const account = {
      ...genAccount("earn-fallback-solana", {
        currency: getCryptoCurrencyById("solana"),
        operationsSize: 0,
      }),
      spendableBalance: new BigNumber(5_000_000_000),
    };
    const { result } = renderHook(
      () => ({ stake: useNavigateToStakeForAccount(), location: useLocation() }),
      {
        initialState: withFlagOverrides({
          stakePrograms: { enabled: true, params: { list: [], redirects: {} } },
        }),
      },
    );

    let outcome: ReturnType<typeof result.current.stake.navigateToStakeForAccount> | undefined;
    act(() => {
      outcome = result.current.stake.navigateToStakeForAccount(account, undefined, {
        source: "stake_position",
      });
    });

    expect(outcome).toEqual({ outcome: "earn_deposit_fallback" });
    expect(result.current.location.pathname).toBe("/earn");
    expect(result.current.location.state).toEqual({
      intent: "deposit",
      cryptoAssetId: "solana",
      accountId: getWalletApiIdFromAccountId(account.id),
    });
  });
});
