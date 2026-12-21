import "../../../__tests__/test-helpers/setup.integration";
import BigNumber from "bignumber.js";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { emptyHistoryCache } from "@ledgerhq/ledger-wallet-framework/account/balanceHistoryCache";
import { performTransparentSync } from "@ledgerhq/coin-bitcoin/synchronisation";
import type { BitcoinContext } from "@ledgerhq/coin-bitcoin/config";
import type { Account } from "@ledgerhq/types-live";
import { bitcoinConfig } from "../../../families/bitcoin/config";
import { fromAccountRaw, toAccountRaw } from "../../../account/serialization";
import { buildContext } from "../api/context";
import { accountModuleGetAccountShape } from "./getAccountShape";
import { listAllOperations, type ModuleAccountData } from "./host";
import { moduleHistoryOf } from "./legacyHistory";
import { setAccountModuleCurrencies } from "./config";

const handedOut: ModuleAccountData[] = [];
const fullReads: boolean[] = [];
jest.mock("./host", () => {
  const actual = jest.requireActual("./host");
  return {
    ...actual,
    getAccountData: async (...args: Parameters<typeof actual.getAccountData>) => {
      const data = await actual.getAccountData(...args);
      handedOut.push(data);
      return data;
    },
    getAccountModule: async (...args: Parameters<typeof actual.getAccountModule>) => {
      const module = await actual.getAccountModule(...args);
      return {
        ...module,
        readBatch: (...read: Parameters<typeof module.readBatch>) => {
          fullReads.push((read[3] as { full?: boolean } | undefined)?.full === true);
          return module.readBatch(...read);
        },
      };
    },
  };
});

const syncConfig = { paginationConfig: {}, blacklistedTokenIds: [] };

type Case = {
  currencyId: string;
  derivationMode: string;
  purpose: string;
  coinType: string;
  xpub: string;
};

const cases: Case[] = [
  {
    currencyId: "bitcoin",
    derivationMode: "",
    purpose: "44'",
    coinType: "0'",
    xpub: "xpub6BuPWhjLqutPV8SF4RMrrn8c3t7uBZbz4CBbThpbg9GYjqRMncra9mjgSfWSK7uMDz37hhzJ8wvkbDDQQJt6VgwLoszvmPiSBtLA1bPLLSn",
  },
  {
    currencyId: "bitcoin",
    derivationMode: "native_segwit",
    purpose: "84'",
    coinType: "0'",
    xpub: "xpub6DM4oxVnZiePFvQMu1RJLQwWUzZQP3UNaLqrGcbJQkAJZYdiRoRivHULWoYN3zBYU4mJRpM3WrGaqo1kS8Q2XFfd9E3QEc9P3MKHwbHz9LB",
  },
  {
    currencyId: "litecoin",
    derivationMode: "segwit",
    purpose: "49'",
    coinType: "2'",
    xpub: "Ltub2ZoEDG8AmPfD8oGoFEvfsKWjeyiXh6TiKYjgLnoVxfeECfQteY6sDF1AuH1iW6ekue2PSwdbbvG2NpFPzLqcgNgteHZPNo6zGthjcAmwxT3",
  },
];

function infoOf(c: Case, initialAccount?: Account) {
  const currency = getCryptoCurrencyById(c.currencyId);
  return {
    address: "",
    currency,
    derivationMode: c.derivationMode,
    derivationPath: `${c.purpose}/${c.coinType}/0'`,
    index: 0,
    initialAccount: initialAccount ?? {
      id: `js:2:${c.currencyId}:${c.xpub}:${c.derivationMode}`,
      xpub: c.xpub,
      currency,
      derivationMode: c.derivationMode,
      index: 0,
      freshAddress: "",
      freshAddressPath: `${c.purpose}/${c.coinType}/0'/0/0`,
      operations: [],
      pendingOperations: [],
    },
  } as any;
}

/** The account the app stores once a sync's shape is applied. */
function accountOf(c: Case, shape: Partial<Account>): Account {
  return {
    type: "Account",
    seedIdentifier: c.xpub,
    derivationMode: c.derivationMode,
    index: 0,
    freshAddress: "",
    freshAddressPath: `${c.purpose}/${c.coinType}/0'/0/0`,
    used: true,
    balance: new BigNumber(0),
    spendableBalance: new BigNumber(0),
    creationDate: new Date(0),
    blockHeight: 0,
    currency: getCryptoCurrencyById(c.currencyId),
    operationsCount: 0,
    operations: [],
    pendingOperations: [],
    lastSyncDate: new Date(0),
    balanceHistoryCache: emptyHistoryCache,
    swapHistory: [],
    ...shape,
  } as Account;
}

/**
 * What `app.json` holds for the account: its raw form, through JSON, written by the bridge its
 * currency goes to (the generic one once listed for the account module).
 */
async function restart(
  account: Account,
  viaModule = true,
): Promise<{ account: Account; bytes: number }> {
  setAccountModuleCurrencies(() => (viaModule ? [account.currency.id] : []));
  const json = JSON.stringify(await toAccountRaw(account));
  return { account: await fromAccountRaw(JSON.parse(json)), bytes: Buffer.byteLength(json) };
}

const syncViaModule = (c: Case, initialAccount?: Account) =>
  accountModuleGetAccountShape("bitcoin", "local")(infoOf(c, initialAccount), syncConfig);

const syncViaCoinModule = (c: Case) =>
  performTransparentSync(
    infoOf(c),
    () => Promise.reject(new Error("no device: the xpub is in the account id")),
    buildContext(c.currencyId) as unknown as BitcoinContext,
  );

const sortedIds = (rows: { id: string }[]) => rows.map(op => op.id).sort();

describe("a UTXO account on the account module, in the storage of today", () => {
  beforeAll(() => {
    LiveConfig.setConfig(bitcoinConfig);
  });

  afterEach(() => {
    handedOut.length = 0;
    fullReads.length = 0;
    setAccountModuleCurrencies(() => []);
  });

  it.each(cases)("$currencyId $derivationMode: stores it as the bitcoin bridge does", async c => {
    const viaCoinModule = await restart(accountOf(c, await syncViaCoinModule(c)), false);
    const viaModule = await restart(accountOf(c, await syncViaModule(c)));

    const state = Buffer.byteLength(JSON.stringify(viaModule.account.accountModule));
    const rows = viaModule.account.operations.length;
    expect(Object.keys(viaModule.account.accountModule ?? {})).toEqual(["state"]);
    const hashes = (a: Account) => [...new Set(a.operations.map(op => op.hash))].sort();
    expect(hashes(viaModule.account)).toEqual(hashes(viaCoinModule.account));
    expect(viaModule.bytes - viaCoinModule.bytes).toBeLessThan(state + 64 * rows);
  });

  it.each(cases)(
    "$currencyId $derivationMode: reads the module's whole history back from the rows",
    async c => {
      const shape = await syncViaModule(c);
      const written = await listAllOperations(handedOut[0]);
      const { account } = await restart(accountOf(c, shape));

      const history = moduleHistoryOf(account, c.xpub);

      expect(sortedIds(history)).toEqual(sortedIds(written));
      const byId = new Map(written.map(op => [op.id, op]));
      for (const op of history) {
        const source = byId.get(op.id);
        expect([op.id, op.hash, op.type, op.block?.height ?? null, op.details?.inputs]).toEqual([
          source?.id,
          source?.hash,
          source?.type,
          source?.block?.height ?? null,
          (source?.details as { inputs?: string[] } | undefined)?.inputs,
        ]);
      }
      expect(
        account.operations.every(op => Array.isArray((op.extra as { inputs?: unknown }).inputs)),
      ).toBe(true);
    },
  );

  it.each(cases)(
    "$currencyId $derivationMode: resumes after a restart without reading it in full",
    async c => {
      const shape = await syncViaModule(c);
      const first = await restart(accountOf(c, shape));

      const resources = (a: Partial<Account>) =>
        (a as { bitcoinResources?: unknown }).bitcoinResources;
      expect(resources(shape)).toBeDefined();
      expect(resources(first.account)).toEqual(resources(shape));
      const second = await restart(accountOf(c, await syncViaModule(c, first.account)));

      expect(fullReads).toEqual([true, false]);
      expect(second.account.operations).toEqual(first.account.operations);
      expect(second.account.balance.toFixed()).toBe(first.account.balance.toFixed());
      expect(second.bytes).toBe(first.bytes);
    },
  );
});
