import "../../../__tests__/test-helpers/setup.integration";
import BigNumber from "bignumber.js";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { emptyHistoryCache } from "@ledgerhq/ledger-wallet-framework/account/balanceHistoryCache";
import type { Account } from "@ledgerhq/types-live";
import type { AccountOperation } from "@ledgerhq/account-module-framework";
import { evmConfig } from "../../../families/evm/config";
import { tezosConfig } from "../../../families/tezos/config";
import { stellarConfig } from "../../../families/stellar/config";
import { fromAccountRaw, toAccountRaw } from "../../../account/serialization";
import { genericGetAccountShape } from "../getAccountShape";
import { readAccountModule, type AccountModuleSnapshot } from "./read";
import { descriptorOf } from "./host";
import { moduleHistoryOf } from "./legacyHistory";
import { accountUUIDOf, setAccountModuleHost } from "./shared";
import { createAccountLock, createMemoryAccountStores } from "@features/platform-coin-modules";
import { isInBlock } from "./operations";

let listed = false;
jest.mock("./config", () => ({
  ...jest.requireActual("./config"),
  isListedAccountModuleCurrency: () => listed,
}));

const reads: Promise<AccountModuleSnapshot>[] = [];
jest.mock("./read", () => {
  const actual = jest.requireActual("./read");
  return {
    ...actual,
    readAccountModule: (...args: Parameters<typeof actual.readAccountModule>) => {
      const read = actual.readAccountModule(...args);
      reads.push(read);
      return read;
    },
  };
});

const sortedIds = (operations: { id: string }[] | undefined) =>
  (operations ?? []).map(op => op.id).sort();

const syncConfig = { paginationConfig: {}, blacklistedTokenIds: [] };

type Case = { network: string; currencyId: string; address: string; derivationPath: string };

const cases: Case[] = [
  {
    network: "evm",
    currencyId: "ethereum",
    address: "0x6F3Fb5425673adB4c8aE74f53117e90A0Db1cB79",
    derivationPath: "44'/60'/0'/0/0",
  },
  {
    network: "tezos",
    currencyId: "tezos",
    address: "tz1YgPMnXGFojDyVpmPUUUW3V8amsrt9Wua7",
    derivationPath: "44'/1729'/0'/0'",
  },
  {
    network: "stellar",
    currencyId: "stellar",
    address: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
    derivationPath: "44'/148'/0'",
  },
];

function infoOf({ currencyId, address, derivationPath }: Case) {
  return {
    address,
    currency: getCryptoCurrencyById(currencyId),
    derivationMode: "",
    derivationPath,
    index: 0,
  };
}

/** The account the app stores once a sync's shape is applied. */
function accountOf(c: Case, shape: Partial<Account>): Account {
  const info = infoOf(c);
  return {
    type: "Account",
    id: shape.id as string,
    seedIdentifier: c.address,
    derivationMode: "",
    index: 0,
    freshAddress: c.address,
    freshAddressPath: c.derivationPath,
    used: true,
    balance: new BigNumber(0),
    spendableBalance: new BigNumber(0),
    creationDate: new Date(0),
    blockHeight: 0,
    currency: info.currency,
    operationsCount: 0,
    operations: [],
    pendingOperations: [],
    lastSyncDate: new Date(0),
    balanceHistoryCache: emptyHistoryCache,
    swapHistory: [],
    ...shape,
  } as Account;
}

async function sync(c: Case, viaModule: boolean, initialAccount?: Account) {
  listed = viaModule;
  return genericGetAccountShape(c.network, "local")(
    { ...infoOf(c), ...(initialAccount ? { initialAccount } : {}) } as never,
    syncConfig,
  );
}

/** What `app.json` holds for the account: its raw form, through JSON. */
async function restart(account: Account): Promise<{ account: Account; bytes: number }> {
  const json = JSON.stringify(await toAccountRaw(account));
  return { account: await fromAccountRaw(JSON.parse(json)), bytes: Buffer.byteLength(json) };
}

describe("an account on the account module, in the storage of today", () => {
  beforeAll(() => {
    LiveConfig.setConfig({ ...evmConfig, ...tezosConfig, ...stellarConfig });
  });

  afterEach(() => {
    listed = false;
    reads.length = 0;
  });

  it.each(cases)("$currencyId: stores it as the coin module path does", async c => {
    const viaCoinModule = await restart(accountOf(c, await sync(c, false)));
    const viaModule = await restart(accountOf(c, await sync(c, true)));

    expect(Object.keys(viaModule.account.accountModule ?? {})).toEqual(["state"]);
    expect(sortedIds(viaModule.account.operations)).toEqual(
      sortedIds(viaCoinModule.account.operations),
    );
    // Only the module state and a short reference per row come on top.
    const state = Buffer.byteLength(JSON.stringify(viaModule.account.accountModule));
    const rows = viaModule.account.operations.length;
    expect(viaModule.bytes - viaCoinModule.bytes).toBeLessThan(state + 64 * rows);
  });

  it.each(cases)("$currencyId: reads the module's whole history back from the rows", async c => {
    const { account } = await restart(accountOf(c, await sync(c, true)));
    const descriptor = descriptorOf({
      currencyId: c.currencyId,
      index: 0,
      key: c.address,
      derivationPath: c.derivationPath,
    });
    const isAccount = (who: unknown) =>
      typeof who === "string" && who.toLowerCase() === c.address.toLowerCase();
    const ownsSequence = (op: AccountOperation) => {
      const owner = op.details?.sequenceOwner;
      return owner === undefined ? isAccount(op.feesPayer) : isAccount(owner);
    };
    const fresh = await readAccountModule({
      currency: account.currency,
      kind: "local",
      bridgeApi: {},
      descriptor,
      stored: undefined,
      maxOperations: undefined,
    });

    const stored = moduleHistoryOf(account, c.address).filter(isInBlock);

    // One row per transaction, type and account: a second operation of the same type in one
    // transaction (two transfers of a token) has no row of its own, today as on the coin module path.
    const storedIds = new Set(stored.map(op => op.id));
    const rowKeys = new Set(stored.map(op => `${op.hash}|${op.type}`));
    const missing = fresh.operations.filter(op => !storedIds.has(op.id));
    expect(missing.filter(op => !rowKeys.has(`${op.hash}|${op.type}`))).toEqual([]);
    expect(stored.every(op => fresh.operations.some(f => f.id === op.id))).toBe(true);
    const byId = new Map(fresh.operations.map(op => [op.id, op]));
    for (const op of stored) {
      const original = byId.get(op.id)!;
      expect({
        hash: op.hash,
        type: op.type,
        height: op.block?.height,
        payer: op.feesPayer === c.address,
        sequence: op.details?.sequence?.toString(),
      }).toEqual({
        hash: original.hash,
        type: original.type,
        height: original.block?.height,
        payer: isAccount(original.feesPayer),
        // The module reads only the sequences the account owns.
        sequence: ownsSequence(original) ? original.details?.sequence?.toString() : undefined,
      });
    }
  });

  it.each(cases)("$currencyId: resumes after a restart without reading it all again", async c => {
    const first = accountOf(c, await sync(c, true));
    const { account: restarted } = await restart(first);
    reads.length = 0;

    const second = await sync(c, true, restarted);

    expect((await reads[0]).full).toBe(false);
    expect(sortedIds(second.operations)).toEqual(sortedIds(first.operations));
    expect(second.balance?.toString()).toBe(first.balance.toString());
  });

  it.each(cases)("$currencyId: moves from the coin module path on a first full read", async c => {
    const { account: stored } = await restart(accountOf(c, await sync(c, false)));
    reads.length = 0;

    const moved = await sync(c, true, stored);

    expect((await reads[0]).full).toBe(true);
    expect(sortedIds(moved.operations)).toEqual(sortedIds(stored.operations));
  });

  it.each(cases)(
    "$currencyId: goes back to the coin module path with the rows it wrote",
    async c => {
      const { account: stored } = await restart(accountOf(c, await sync(c, true)));

      const back = await sync(c, false, stored);

      expect(sortedIds(back.operations)).toEqual(sortedIds(stored.operations));
    },
  );

  it("ethereum: with the app's host, resumes from the stored account and leaves the host's stores alone", async () => {
    const c = cases[0];
    const storesOf = createMemoryAccountStores();
    setAccountModuleHost({
      isCurrencySupported: () => true,
      getAccountModule: async () => undefined,
      lock: createAccountLock(),
      storesOf,
    });
    try {
      const { account } = await restart(accountOf(c, await sync(c, true)));
      const { account: next } = await restart(accountOf(c, await sync(c, true, account)));

      expect((await reads[1]).full).toBe(false);
      expect(sortedIds(next.operations)).toEqual(sortedIds(account.operations));
      const uuid = accountUUIDOf(next);
      expect(uuid).toBeDefined();
      expect(await storesOf(uuid as string).state.get()).toBeUndefined();
      expect((await storesOf(uuid as string).history.list()).items).toEqual([]);
    } finally {
      setAccountModuleHost(undefined);
    }
  });
});
