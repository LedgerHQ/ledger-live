import { computeAccountUUID } from "@domain/entity-account/descriptor";
import type { AccountModuleHost } from "@features/platform-account-source-coin-module";
import { createAccountLock, createMemoryAccountStores } from "@features/platform-coin-modules";
import type { AccountDescriptor } from "@ledgerhq/account-module-framework";
import { fromLegacyAccount } from "../../../account/accountDescriptor";
import { exportAccountData, getAccountData, underAccountLock } from "./host";
import { accountUUIDOf, setAccountModuleHost } from "./shared";

const XPUB =
  "xpub661MyMwAqRbcFtXgS5sYJABqqG9YLmC4Q1Rdap9gSE8NqtwybGhePY2gZ29ESFjqJoCu1Rupje8YtGqsefD265TMg7usUDFdp6W1EGMcet8";

const descriptor: AccountDescriptor = {
  network: "bitcoin",
  index: 0,
  key: XPUB,
  derivationPath: "84'/0'/0'",
};

const ACCOUNT_UUID = "account-uuid";
const synced = { version: 2, data: { synced: "by the source" } };
const stale = { version: 1, data: { synced: "before the restart" } };

function sharedHost(): AccountModuleHost {
  return {
    isCurrencySupported: () => true,
    getAccountModule: async () => undefined,
    lock: createAccountLock(),
    storesOf: createMemoryAccountStores(),
  };
}

describe("generic bridge on the app's account module host", () => {
  afterEach(() => setAccountModuleHost(undefined));

  it("seeds the host's stores from the account record when they hold nothing yet", async () => {
    setAccountModuleHost(sharedHost());

    const data = await getAccountData(descriptor, { state: stale, history: [] }, ACCOUNT_UUID);

    expect(await data.state.get()).toEqual(stale);
  });

  it("keeps what the host's stores hold over an older account record", async () => {
    const host = sharedHost();
    setAccountModuleHost(host);
    await host.storesOf?.(ACCOUNT_UUID).state.put(synced);

    const data = await getAccountData(descriptor, { state: stale, history: [] }, ACCOUNT_UUID);

    expect(await data.state.get()).toEqual(synced);
  });

  it("writes to the same stores the account data source reads", async () => {
    const host = sharedHost();
    setAccountModuleHost(host);

    const data = await getAccountData(descriptor, undefined, ACCOUNT_UUID);
    await data.state.put(synced);

    expect(await host.storesOf?.(ACCOUNT_UUID).state.get()).toEqual(synced);
  });

  it("exports a copy of the host's stores into the account record", async () => {
    setAccountModuleHost(sharedHost());
    const data = await getAccountData(descriptor, undefined, ACCOUNT_UUID);
    await data.state.put(synced);

    expect(await exportAccountData(data)).toEqual({ state: synced, history: [] });
  });

  it("keeps stores of its own for an account with no AccountUUID", async () => {
    const host = sharedHost();
    setAccountModuleHost(host);

    const data = await getAccountData(descriptor, { state: stale, history: [] }, undefined);
    await data.state.put(synced);

    expect(await host.storesOf?.(ACCOUNT_UUID).state.get()).toBeUndefined();
  });

  it("runs the tasks of one account one after the other under the host's lock", async () => {
    setAccountModuleHost(sharedHost());
    const steps: string[] = [];
    let releaseFirst: () => void = () => undefined;
    const firstHeld = new Promise<void>(resolve => (releaseFirst = resolve));

    const first = underAccountLock(ACCOUNT_UUID, async () => {
      steps.push("first starts");
      await firstHeld;
      steps.push("first ends");
    });
    const second = underAccountLock(ACCOUNT_UUID, async () => {
      steps.push("second starts");
    });
    await Promise.resolve();
    releaseFirst();
    await Promise.all([first, second]);

    expect(steps).toEqual(["first starts", "first ends", "second starts"]);
  });
});

describe("accountUUIDOf", () => {
  const bitcoinAccount = {
    id: "js:2:bitcoin:xpub:native_segwit",
    derivationMode: "native_segwit" as const,
    index: 0,
    xpub: XPUB,
    currency: { id: "bitcoin" },
    freshAddress: "",
  };

  it("keys a legacy account as the account data layer does", () => {
    expect(accountUUIDOf(bitcoinAccount)).toBe(
      computeAccountUUID(fromLegacyAccount(bitcoinAccount)),
    );
  });

  it("gives no AccountUUID to an account no descriptor expresses", () => {
    expect(accountUUIDOf({ ...bitcoinAccount, xpub: undefined })).toBeUndefined();
  });
});
