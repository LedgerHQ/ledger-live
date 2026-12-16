import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { generateMockAccounts } from "./generateMockAccounts";

const currencies = [getCryptoCurrencyById("bitcoin"), getCryptoCurrencyById("ethereum")];

describe("generateMockAccounts", () => {
  it("generates one account per picked currency", async () => {
    const accounts = await generateMockAccounts(
      { kind: "custom", currencyIds: ["bitcoin", "ethereum"], tokenIds: [] },
      currencies,
      [],
    );

    expect(accounts.map(({ currency }) => currency.id)).toEqual(["bitcoin", "ethereum"]);
  });

  it("generates the requested count of random accounts", async () => {
    const accounts = await generateMockAccounts({ kind: "random", count: 4 }, currencies, []);

    expect(accounts).toHaveLength(4);
  });

  it("generates an Ethereum account with a zero balance and no operations", async () => {
    const [account] = await generateMockAccounts({ kind: "empty" }, currencies, []);

    expect(account.currency.id).toBe("ethereum");
    expect(account.balance.isZero()).toBe(true);
    expect(account.operations).toHaveLength(0);
  });

  it("generates no stock account without stock tokens", async () => {
    expect(await generateMockAccounts({ kind: "stocks" }, currencies, [])).toEqual([]);
  });
});
