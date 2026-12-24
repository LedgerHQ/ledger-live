import "../../../__tests__/test-helpers/setup.integration";
import BigNumber from "bignumber.js";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { emptyHistoryCache } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { Account } from "@ledgerhq/types-live";
import { fromAccountRaw, toAccountRaw } from "../../../account/serialization";
import { evmConfig } from "../../../families/evm/config";
import { stellarConfig } from "../../../families/stellar/config";
import { tezosConfig } from "../../../families/tezos/config";
import { genericGetAccountShape } from "../getAccountShape";
import { readAccountModule } from "./read";

let listed = false;
jest.mock("./config", () => ({
  ...jest.requireActual("./config"),
  isListedAccountModuleCurrency: () => listed,
}));
jest.mock("./read", () => {
  const actual = jest.requireActual("./read");
  return { ...actual, readAccountModule: jest.fn(actual.readAccountModule) };
});

type Case = { network: string; currencyId: string; address: string; path: string };

const cases: Case[] = [
  {
    network: "evm",
    currencyId: "ethereum",
    address: "0x6F3Fb5425673adB4c8aE74f53117e90A0Db1cB79",
    path: "44'/60'/0'/0/0",
  },
  {
    network: "tezos",
    currencyId: "tezos",
    address: "tz1YgPMnXGFojDyVpmPUUUW3V8amsrt9Wua7",
    path: "44'/1729'/0'/0'",
  },
  {
    network: "stellar",
    currencyId: "stellar",
    address: "GBAMU3EJX6KLW2JEIAIEAYNLPKHFPJR6OYQYX5HPYB3CVQ6QD4XUJ23J",
    path: "44'/148'/0'",
  },
];

async function sync(
  { network, currencyId, address, path }: Case,
  initialAccount?: Account,
): Promise<Account> {
  const currency = getCryptoCurrencyById(currencyId);
  const info = { address, currency, derivationMode: "", derivationPath: path, index: 0 };
  const shape = await genericGetAccountShape(network, "local")(
    { ...info, initialAccount } as never,
    { paginationConfig: {}, blacklistedTokenIds: [] },
  );
  return {
    type: "Account",
    seedIdentifier: address,
    derivationMode: "",
    index: 0,
    freshAddress: address,
    freshAddressPath: path,
    used: true,
    creationDate: new Date(0),
    lastSyncDate: new Date(0),
    currency,
    pendingOperations: [],
    swapHistory: [],
    balance: new BigNumber(0),
    spendableBalance: new BigNumber(0),
    balanceHistoryCache: emptyHistoryCache,
    ...shape,
  } as Account;
}

const save = async (account: Account) => JSON.stringify(await toAccountRaw(account));
const idsOf = ({ operations }: Account) => operations.map(({ id }) => id).sort();

describe("an account synced by the account module, saved then loaded, on mainnet", () => {
  beforeAll(() => {
    LiveConfig.setConfig({ ...evmConfig, ...tezosConfig, ...stellarConfig });
  });
  beforeEach(() => {
    listed = true;
    jest.mocked(readAccountModule).mockClear();
  });

  it.each(cases)("resumes without a full read on $currencyId", async account => {
    const first = await sync(account);
    const loaded = await fromAccountRaw(JSON.parse(await save(first)));

    const second = await sync(account, loaded);

    const [firstRead, secondRead] = await Promise.all(
      jest.mocked(readAccountModule).mock.results.map(({ value }) => value),
    );
    expect(firstRead.full).toBe(true);
    expect(secondRead.full).toBe(false);
    expect(first.operations.length).toBeGreaterThan(0);
    expect(idsOf(second)).toEqual(idsOf(first));
    expect(second.balance).toEqual(first.balance);
  });

  it.each(cases)("adds the state and one short reference per row on $currencyId", async account => {
    const withModule = await sync(account);
    listed = false;
    const withoutModule = await sync(account);

    const added = (await save(withModule)).length - (await save(withoutModule)).length;

    const rows = [withModule, ...(withModule.subAccounts ?? [])].flatMap(a => a.operations).length;
    const state = JSON.stringify(withModule.accountModule).length;
    expect(added).toBeLessThan(state + 100 * rows);
  });
});
