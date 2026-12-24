import "../../__tests__/test-helpers/setup.integration";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { evmConfig } from "../../families/evm/config";
import { stellarConfig } from "../../families/stellar/config";
import { tezosConfig } from "../../families/tezos/config";
import { genericGetAccountShape } from "./getAccountShape";

let listed = false;
jest.mock("./account-module/config", () => ({
  ...jest.requireActual("./account-module/config"),
  isListedAccountModuleCurrency: () => listed,
}));

const syncConfig = { paginationConfig: {}, blacklistedTokenIds: [] };

type Synced = Awaited<ReturnType<ReturnType<typeof genericGetAccountShape>>> & {
  stakingPositions?: unknown[];
};

async function syncBothWays(
  network: string,
  info: Record<string, unknown>,
): Promise<{ coinModule: Synced; accountModule: Synced }> {
  listed = false;
  const coinModule = await genericGetAccountShape(network, "local")(info as never, syncConfig);
  listed = true;
  const accountModule = await genericGetAccountShape(network, "local")(info as never, syncConfig);
  return { coinModule, accountModule };
}

const idsOf = (operations: { id: string }[] | undefined) =>
  (operations ?? []).map(op => op.id).sort();

describe("genericGetAccountShape through the account module, on mainnet", () => {
  beforeAll(() => {
    LiveConfig.setConfig({ ...evmConfig, ...tezosConfig, ...stellarConfig });
  });

  afterEach(() => {
    listed = false;
  });

  it("syncs an Ethereum account as the coin module path does", async () => {
    const { coinModule, accountModule } = await syncBothWays("evm", {
      address: "0x6F3Fb5425673adB4c8aE74f53117e90A0Db1cB79",
      currency: getCryptoCurrencyById("ethereum"),
      derivationMode: "",
      index: 0,
    });

    expect(accountModule.accountModule).toBeDefined();
    expect(accountModule.balance?.toString()).toBe(coinModule.balance?.toString());
    expect(idsOf(accountModule.operations)).toEqual(idsOf(coinModule.operations));
  });

  const tezosAccount = {
    address: "tz1YgPMnXGFojDyVpmPUUUW3V8amsrt9Wua7",
    currency: getCryptoCurrencyById("tezos"),
    derivationMode: "",
    index: 0,
  };

  it("syncs a delegating and staking Tezos account, positions included", async () => {
    const { coinModule, accountModule } = await syncBothWays("tezos", tezosAccount);

    expect(accountModule.accountModule).toBeDefined();
    expect(accountModule.balance?.toString()).toBe(coinModule.balance?.toString());
    expect(accountModule.spendableBalance?.toString()).toBe(
      coinModule.spendableBalance?.toString(),
    );
    expect(coinModule.stakingPositions?.length).toBeGreaterThan(0);
    expect(accountModule.stakingPositions).toEqual(coinModule.stakingPositions);
  });

  it("lists the Tezos operations the coin module path lists", async () => {
    const { coinModule, accountModule } = await syncBothWays("tezos", tezosAccount);

    expect(idsOf(accountModule.operations)).toEqual(idsOf(coinModule.operations));
  });

  const stellarAccount = {
    address: "GBAMU3EJX6KLW2JEIAIEAYNLPKHFPJR6OYQYX5HPYB3CVQ6QD4XUJ23J",
    currency: getCryptoCurrencyById("stellar"),
    derivationMode: "",
    derivationPath: "44'/148'/0'",
    index: 0,
  };

  it("syncs a Stellar account as the coin module path does", async () => {
    const { coinModule, accountModule } = await syncBothWays("stellar", stellarAccount);

    expect(accountModule.accountModule).toBeDefined();
    expect(accountModule.balance?.toString()).toBe(coinModule.balance?.toString());
    expect(idsOf(accountModule.operations)).toEqual(idsOf(coinModule.operations));
  });

  it("keeps the operations of a Stellar account on its second sync", async () => {
    listed = true;
    const sync = genericGetAccountShape("stellar", "local");
    const first = await sync(stellarAccount as never, syncConfig);
    const second = await sync(
      { ...stellarAccount, initialAccount: { pendingOperations: [], ...first } } as never,
      syncConfig,
    );

    expect(second.operations?.length).toBeGreaterThan(0);
    expect(idsOf(second.operations)).toEqual(idsOf(first.operations));
  });
});
