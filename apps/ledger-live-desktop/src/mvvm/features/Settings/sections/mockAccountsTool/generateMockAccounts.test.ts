import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import { generateMockAccounts } from "./generateMockAccounts";

describe("generateMockAccounts", () => {
  it("picks the random accounts among the offered currencies", async () => {
    const accounts = await generateMockAccounts(
      { kind: "random", count: 3 },
      [getCryptoCurrencyById("bitcoin")],
      [],
    );

    expect(accounts.map(([account]) => account.currency.id)).toEqual([
      "bitcoin",
      "bitcoin",
      "bitcoin",
    ]);
  });

  it("puts the stocks of each network under one account of that network", async () => {
    const stock = (id: string, network = "ethereum") =>
      mockTokenCurrency({ id: id as never, parentCurrencyId: network as never });

    const accounts = await generateMockAccounts(
      { kind: "stocks" },
      [],
      [stock("ethereum/erc20/a"), stock("bsc/bep20/b", "bsc"), stock("ethereum/erc20/c")],
    );

    expect(
      accounts.map(([account]) => [
        account.currency.id,
        account.subAccounts?.map(({ token }) => token.id),
      ]),
    ).toEqual([
      ["ethereum", ["ethereum/erc20/a", "ethereum/erc20/c"]],
      ["bsc", ["bsc/bep20/b"]],
    ]);
  });
});
