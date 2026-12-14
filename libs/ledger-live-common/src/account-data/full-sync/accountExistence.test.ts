import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { genAccount } from "../../mock/account";
import { createFixtureTokenAccount } from "../../mock/fixtures/cryptoCurrencies";
import { registerAllCoins } from "../../coin-modules/load-all-coins";
import { toAccountExistence } from "./accountExistence";

registerAllCoins();

const findTokenById = jest.fn(async () => undefined);
setCryptoAssetsStore({
  findTokenById,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});

const accountOf = (currencyId: string, fields: Partial<Account> = {}): Account => ({
  ...genAccount(currencyId, { currency: getCryptoCurrencyById("ethereum") }),
  currency: getCryptoCurrencyById(currencyId),
  used: true,
  ...fields,
});

const emptyFields = {
  used: false,
  operationsCount: 0,
  balance: new BigNumber(0),
  subAccounts: [],
} satisfies Partial<Account>;

const ready = { used: true };

describe("toAccountExistence", () => {
  it("never resolves a token", async () => {
    await toAccountExistence(accountOf("hedera"));
    expect(findTokenById).not.toHaveBeenCalled();
  });

  it("tells an account the scan found used, as Account.used", async () => {
    await expect(
      toAccountExistence(accountOf("ethereum", { ...emptyFields, used: true })),
    ).resolves.toEqual(ready);
  });

  it("tells an account scan found unused does not exist, as Account.used", async () => {
    await expect(toAccountExistence(accountOf("tron", emptyFields))).resolves.toEqual({
      used: false,
    });
  });

  it("counts a VeChain account holding only an empty VTHO as not existing, as its scan does", async () => {
    const vtho = { ...createFixtureTokenAccount("01"), balance: new BigNumber(0) };
    const vechain = (fields: Partial<Account>) =>
      accountOf("vechain", { ...emptyFields, used: true, subAccounts: [vtho], ...fields });
    await expect(toAccountExistence(vechain({}))).resolves.toEqual({ used: false });
    await expect(toAccountExistence(vechain({ operationsCount: 1 }))).resolves.toEqual(ready);
    await expect(
      toAccountExistence(vechain({ subAccounts: [{ ...vtho, balance: new BigNumber(1) }] })),
    ).resolves.toEqual(ready);
  });

  it("counts a Kaspa account as used once it has an operation, as its scan does, not on a balance alone", async () => {
    const kaspa = (fields: Partial<Account>) =>
      accountOf("kaspa", { ...emptyFields, used: true, operations: [], ...fields });
    await expect(toAccountExistence(kaspa({ balance: new BigNumber(1) }))).resolves.toEqual({
      used: false,
    });
    const [operation] = genAccount("kaspa-op", { operationsSize: 1 }).operations;
    await expect(toAccountExistence(kaspa({ operations: [operation] }))).resolves.toEqual(ready);
  });

  it.each(["hedera", "ripple", "stellar"])(
    "applies the default to a %s account",
    async currencyId => {
      await expect(toAccountExistence(accountOf(currencyId, emptyFields))).resolves.toEqual({
        used: false,
      });
    },
  );
});
