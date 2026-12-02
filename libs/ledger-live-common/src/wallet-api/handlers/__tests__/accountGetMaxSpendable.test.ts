import BigNumber from "bignumber.js";
import { UnsupportedMaxSpendableFilter } from "@ledgerhq/ledger-wallet-framework/errors";
import { createAccountGetMaxSpendableHandler } from "../accountGetMaxSpendable";
import { getAccountIdFromWalletAccountId, resolveWalletApiMaxSpendable } from "../../converters";
import { createFixtureAccount } from "../../logic/__tests__/testHelpers";
import { getDepsFrom, makeHandlerDeps } from "./testHelpers";

jest.mock("../../converters", () => ({
  ...jest.requireActual("../../converters"),
  getAccountIdFromWalletAccountId: jest.fn(),
  resolveWalletApiMaxSpendable: jest.fn(),
}));

describe("createAccountGetMaxSpendableHandler", () => {
  const poolRows = [
    { value: new BigNumber(100), pool: "transparent" },
    { value: new BigNumber(500), pool: "ironwood", private: true },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function createHandler(account = createFixtureAccount("01")) {
    return createAccountGetMaxSpendableHandler(
      getDepsFrom(makeHandlerDeps({ accounts: [account] })),
    );
  }

  it("returns the estimate for the requested account", async () => {
    const account = createFixtureAccount("01");
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    jest.mocked(resolveWalletApiMaxSpendable).mockResolvedValue(new BigNumber(800));

    await expect(createHandler(account)({ accountId: "wallet-account-id" })).resolves.toBe("800");
    expect(resolveWalletApiMaxSpendable).toHaveBeenCalledWith(account, account, undefined);
  });

  it("passes the pool filters to the estimate", async () => {
    const account = { ...createFixtureAccount("01"), balances: poolRows };
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    jest.mocked(resolveWalletApiMaxSpendable).mockResolvedValue(new BigNumber(450));

    await expect(
      createHandler(account)({
        accountId: "wallet-account-id",
        pools: ["ironwood"],
        private: true,
      }),
    ).resolves.toBe("450");
    expect(resolveWalletApiMaxSpendable).toHaveBeenCalledWith(account, account, {
      pools: ["ironwood"],
      private: true,
    });
  });

  it("passes a private filter alone to the estimate", async () => {
    const account = { ...createFixtureAccount("01"), balances: poolRows };
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    jest.mocked(resolveWalletApiMaxSpendable).mockResolvedValue(new BigNumber(90));

    await createHandler(account)({ accountId: "wallet-account-id", private: false });

    expect(resolveWalletApiMaxSpendable).toHaveBeenCalledWith(account, account, {
      private: false,
    });
  });

  it("calls the estimate without filters when none is given", async () => {
    const account = createFixtureAccount("01");
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    jest.mocked(resolveWalletApiMaxSpendable).mockResolvedValue(new BigNumber(1));

    await createHandler(account)({ accountId: "wallet-account-id" });

    expect(resolveWalletApiMaxSpendable).toHaveBeenCalledWith(account, account, undefined);
  });

  it.each([
    ["several pools", { pools: ["transparent", "ironwood"] }],
    ["an unknown pool", { pools: ["sapling"] }],
    ["a pool and a private flag that select no row", { pools: ["transparent"], private: true }],
  ])("rejects with UnsupportedMaxSpendableFilter for %s", async (_label, params) => {
    const account = { ...createFixtureAccount("01"), balances: poolRows };
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);

    const rejection = createHandler(account)({ accountId: "wallet-account-id", ...params });

    await expect(rejection).rejects.toBeInstanceOf(UnsupportedMaxSpendableFilter);
    await expect(rejection).rejects.toMatchObject({ name: "UnsupportedMaxSpendableFilter" });
    expect(resolveWalletApiMaxSpendable).not.toHaveBeenCalled();
  });

  it("rejects an account with no balance rows when a filter is given", async () => {
    const account = createFixtureAccount("01");
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);

    await expect(
      createHandler(account)({ accountId: "wallet-account-id", private: false }),
    ).rejects.toBeInstanceOf(UnsupportedMaxSpendableFilter);
  });

  it("serializes a large estimate as a decimal integer string", async () => {
    const account = createFixtureAccount("01");
    const maxSpendable = new BigNumber("1e+21");
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    jest.mocked(resolveWalletApiMaxSpendable).mockResolvedValue(maxSpendable);

    expect(maxSpendable.toString()).toBe("1e+21");
    await expect(createHandler(account)({ accountId: "wallet-account-id" })).resolves.toBe(
      "1000000000000000000000",
    );
  });

  it("rejects when the estimate cannot be computed", async () => {
    const account = createFixtureAccount("01");
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    jest.mocked(resolveWalletApiMaxSpendable).mockResolvedValue(undefined);

    await expect(createHandler(account)({ accountId: "wallet-account-id" })).rejects.toThrow(
      "account.getMaxSpendable failed",
    );
  });

  it("rejects when the wallet account id is unknown", async () => {
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(undefined);

    await expect(createHandler()({ accountId: "missing" })).rejects.toThrow(
      "accountId missing unknown",
    );
  });
});
