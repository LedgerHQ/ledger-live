import "../../../../__tests__/test-helpers/setup.integration";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { performTransparentSync } from "@ledgerhq/coin-bitcoin/synchronisation";
import type { BitcoinContext } from "@ledgerhq/coin-bitcoin/config";
import { bitcoinConfig } from "../../../../families/bitcoin/config";
import { buildContext } from "../../api/context";
import { accountModuleGetAccountShape } from "../getAccountShape";

// Public Litecoin accounts with a history on mainnet, one per derivation mode.
const ACCOUNTS = [
  {
    label: "legacy",
    derivationMode: "",
    purpose: "44'",
    xpub: "Ltub2YRPRjnvZVoBBbfDrEV3jJdGQCTMHgKg1V1mnAZuQbbSY6XPhufcRTpoGB4595dUuW1GSDy6CApUYmCfwA4YjG5JWrAFd4GBR1WRJ8Jm6cM",
  },
  {
    label: "segwit",
    derivationMode: "segwit",
    purpose: "49'",
    xpub: "Ltub2ZoEDG8AmPfD8oGoFEvfsKWjeyiXh6TiKYjgLnoVxfeECfQteY6sDF1AuH1iW6ekue2PSwdbbvG2NpFPzLqcgNgteHZPNo6zGthjcAmwxT3",
  },
];
const syncConfig = { paginationConfig: {}, blacklistedTokenIds: [] };
const currency = getCryptoCurrencyById("litecoin");

const infoOf = ({ derivationMode, purpose, xpub }: (typeof ACCOUNTS)[number]) => {
  const initialAccount = {
    id: `js:2:litecoin:${xpub}:${derivationMode}`,
    xpub,
    currency,
    derivationMode,
    index: 0,
    freshAddress: "",
    freshAddressPath: `${purpose}/2'/0'/0/0`,
    operations: [],
    pendingOperations: [],
  };
  return {
    address: "",
    currency,
    derivationMode,
    derivationPath: `${purpose}/2'/0'`,
    index: 0,
    initialAccount,
  } as any;
};

describe("accountModuleGetAccountShape on Litecoin", () => {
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
        buildContext("litecoin") as unknown as BitcoinContext,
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

  it("resumes from the account module record after a restart", async () => {
    const info = infoOf(ACCOUNTS[1]);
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
