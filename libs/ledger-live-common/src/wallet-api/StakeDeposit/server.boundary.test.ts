import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { createFixtureAccount } from "../../mock/fixtures/cryptoCurrencies";

const ESTIMATE_MODULE = "../../families/solana/stakeDepositEstimate";
const ESTIMATE_DEPENDENCIES = [
  "../../families/solana/stakeLimits",
  "@ledgerhq/coin-solana/network/chain/web3",
] as const;

const solanaAccount = createFixtureAccount("sol", getCryptoCurrencyById("solana"));

describe("the stake deposit handler and the coin module boundary", () => {
  it("loads no Solana code until the first estimate", async () => {
    const loaded: string[] = [];
    const recordLoadOf = (name: string, stub: object = {}) => {
      jest.doMock(name, () => {
        loaded.push(name);
        return stub;
      });
    };

    await jest.isolateModulesAsync(async () => {
      for (const dependency of ESTIMATE_DEPENDENCIES) recordLoadOf(dependency);
      recordLoadOf(ESTIMATE_MODULE, {
        estimateSolanaStakeDepositMax: () => Promise.resolve(new BigNumber(42)),
        SolanaStakeDepositEstimateError: class extends Error {},
      });
      const { registerAllCoins } = await import("../../coin-modules/load-all-coins");
      const { connectLiveApp } = await import("../../test-helpers/walletApiServer");
      const { getWalletApiIdFromAccountId, setWalletApiIdForAccountId } =
        await import("../converters");
      registerAllCoins();

      const { handlers } = await import("./server");
      const liveApp = connectLiveApp(handlers({ accounts: [solanaAccount] }), [
        "custom.stake.deposit.estimate",
      ]);
      expect(loaded).toEqual([]);

      setWalletApiIdForAccountId(solanaAccount.id);
      const response = await liveApp.call("custom.stake.deposit.estimate", {
        accountId: getWalletApiIdFromAccountId(solanaAccount.id),
      });

      expect(response.result).toEqual({ maxAmount: "42" });
      expect(loaded).toEqual([ESTIMATE_MODULE]);
    });
  });
});
