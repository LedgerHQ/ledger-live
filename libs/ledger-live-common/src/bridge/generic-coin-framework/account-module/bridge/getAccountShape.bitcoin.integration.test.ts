import "../../../../__tests__/test-helpers/setup.integration";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { performTransparentSync } from "@ledgerhq/coin-bitcoin/synchronisation";
import type { BitcoinContext } from "@ledgerhq/coin-bitcoin/config";
import { bitcoinConfig } from "../../../../families/bitcoin/config";
import { buildContext } from "../../api/context";
import { accountModuleGetAccountShape } from "../getAccountShape";

// Public Bitcoin accounts with a history on mainnet, one per derivation mode that has one.
const ACCOUNTS = [
  {
    label: "legacy",
    derivationMode: "",
    purpose: "44'",
    xpub: "xpub6BuPWhjLqutPV8SF4RMrrn8c3t7uBZbz4CBbThpbg9GYjqRMncra9mjgSfWSK7uMDz37hhzJ8wvkbDDQQJt6VgwLoszvmPiSBtLA1bPLLSn",
  },
  {
    label: "segwit",
    derivationMode: "segwit",
    purpose: "49'",
    xpub: "xpub6CKb86o7RHSCxuwP5dnxyDySLbnVWypQUxhWpycFZWFTzXuXy3UgGtG3o51oGER6X2UY6zRqd5AXgzNghb9va1FkfzXz6k1RT6EwTwCKejE",
  },
  {
    label: "native segwit",
    derivationMode: "native_segwit",
    purpose: "84'",
    xpub: "xpub6DM4oxVnZiePFvQMu1RJLQwWUzZQP3UNaLqrGcbJQkAJZYdiRoRivHULWoYN3zBYU4mJRpM3WrGaqo1kS8Q2XFfd9E3QEc9P3MKHwbHz9LB",
  },
];
const syncConfig = { paginationConfig: {}, blacklistedTokenIds: [] };
const currency = getCryptoCurrencyById("bitcoin");

const infoOf = ({ derivationMode, purpose, xpub }: (typeof ACCOUNTS)[number]) => {
  const initialAccount = {
    id: `js:2:bitcoin:${xpub}:${derivationMode}`,
    xpub,
    currency,
    derivationMode,
    index: 0,
    freshAddress: "",
    freshAddressPath: `${purpose}/0'/0'/0/0`,
    operations: [],
    pendingOperations: [],
  };
  return {
    address: "",
    currency,
    derivationMode,
    derivationPath: `${purpose}/0'/0'`,
    index: 0,
    initialAccount,
  } as any;
};

describe("accountModuleGetAccountShape on Bitcoin", () => {
  beforeAll(() => {
    LiveConfig.setConfig(bitcoinConfig);
  });

  it.each(ACCOUNTS)("syncs the $label account as the legacy bitcoin bridge does", async account => {
    const info = infoOf(account);
    const [shape, legacy] = await Promise.all([
      accountModuleGetAccountShape("bitcoin", "local")(info, syncConfig),
      performTransparentSync(
        info,
        () => Promise.reject(new Error("no device: the xpub is in the account id")),
        buildContext("bitcoin") as unknown as BitcoinContext,
      ),
    ]);

    expect(shape.id).toBe(legacy.id);
    expect(shape.operations?.length).toBeGreaterThan(0);
    expect(shape.balance?.toFixed()).toBe(legacy.balance?.toFixed());
    expect(shape.freshAddress).toBe(legacy.freshAddress);
    expect(shape.freshAddressPath).toBe(legacy.freshAddressPath);
    const hashes = (ops?: { hash: string }[]) => [...new Set(ops?.map(op => op.hash))].sort();
    expect(hashes(shape.operations)).toEqual(hashes(legacy.operations));
  });

  it("keys a scanned account on the xpub read at its account path", async () => {
    const account = ACCOUNTS[2];
    const { initialAccount: _, ...scan } = infoOf(account);
    const paths: string[] = [];
    const resolveXpub = async (_info: unknown, path: string) => {
      paths.push(path);
      return account.xpub;
    };

    const shape = await accountModuleGetAccountShape(
      "bitcoin",
      "local",
      resolveXpub,
    )({ ...scan, derivationPath: `${account.purpose}/0'/0'/0/0` }, syncConfig);

    expect(paths).toEqual([`${account.purpose}/0'/0'`]);
    expect(shape.id).toBe(`js:2:bitcoin:${account.xpub}:${account.derivationMode}`);
    expect(shape.xpub).toBe(account.xpub);
    expect(shape.operations?.length).toBeGreaterThan(0);
  });

  it("resumes from the account module record after a restart", async () => {
    const info = infoOf(ACCOUNTS[0]);
    const first = await accountModuleGetAccountShape("bitcoin", "local")(info, syncConfig);
    const persisted = JSON.parse(JSON.stringify(first.accountModule));

    const second = await accountModuleGetAccountShape("bitcoin", "local")(
      {
        ...info,
        initialAccount: { ...info.initialAccount, ...first, accountModule: persisted },
      },
      syncConfig,
    );

    expect(second.operations?.map(op => op.id)).toEqual(first.operations?.map(op => op.id));
    expect(second.balance?.toFixed()).toBe(first.balance?.toFixed());
  });
});
