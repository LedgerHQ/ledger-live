import BigNumber from "bignumber.js";
import { UnsupportedMaxSpendableFilter } from "@ledgerhq/ledger-wallet-framework/errors";
import { createAccountGetMaxSpendableHandler } from "../accountGetMaxSpendable";
import { getAccountIdFromWalletAccountId, resolveWalletApiMaxSpendable } from "../../converters";
import { createFixtureAccount } from "../../../mock/fixtures/cryptoCurrencies";
import { getDepsFrom, makeHandlerDeps } from "./testHelpers";

jest.mock("../../converters", () => ({
  ...jest.requireActual("../../converters"),
  getAccountIdFromWalletAccountId: jest.fn(),
  resolveWalletApiMaxSpendable: jest.fn(),
}));

const poolRows = [
  { pool: "transparent", private: false, spendable: new BigNumber(90), value: new BigNumber(100) },
  { pool: "orchard", private: true, spendable: new BigNumber(50), value: new BigNumber(50) },
];

describe("createAccountGetMaxSpendableHandler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("passes a private filter alone to the estimate", async () => {
    const account = { ...createFixtureAccount("01"), balances: poolRows };
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    jest.mocked(resolveWalletApiMaxSpendable).mockResolvedValue(new BigNumber(90));

    const handler = createAccountGetMaxSpendableHandler(
      getDepsFrom(makeHandlerDeps({ accounts: [account] })),
    );

    await expect(handler({ accountId: "wallet-account-id", private: false })).resolves.toBe("90");
    expect(resolveWalletApiMaxSpendable).toHaveBeenCalledWith(account, account, {
      private: false,
    });
  });

  it("calls the estimate without filters when none is given", async () => {
    const account = createFixtureAccount("01");
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    jest.mocked(resolveWalletApiMaxSpendable).mockResolvedValue(new BigNumber(1));

    const handler = createAccountGetMaxSpendableHandler(
      getDepsFrom(makeHandlerDeps({ accounts: [account] })),
    );

    await expect(handler({ accountId: "wallet-account-id" })).resolves.toBe("1");
    expect(resolveWalletApiMaxSpendable).toHaveBeenCalledWith(account, account, undefined);
  });

  it.each([
    ["several pools", { pools: ["transparent", "ironwood"] }],
    ["an unknown pool", { pools: ["sapling"] }],
    ["a pool and a private flag that select no row", { pools: ["transparent"], private: true }],
  ])("rejects with UnsupportedMaxSpendableFilter for %s", async (_label, params) => {
    const account = { ...createFixtureAccount("01"), balances: poolRows };
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);

    const handler = createAccountGetMaxSpendableHandler(
      getDepsFrom(makeHandlerDeps({ accounts: [account] })),
    );

    await expect(handler({ accountId: "wallet-account-id", ...params })).rejects.toBeInstanceOf(
      UnsupportedMaxSpendableFilter,
    );
    expect(resolveWalletApiMaxSpendable).not.toHaveBeenCalled();
  });

  it("serializes a large estimate as a decimal integer string", async () => {
    const account = createFixtureAccount("01");
    const maxSpendable = new BigNumber("1e+21");
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    jest.mocked(resolveWalletApiMaxSpendable).mockResolvedValue(maxSpendable);

    const handler = createAccountGetMaxSpendableHandler(
      getDepsFrom(makeHandlerDeps({ accounts: [account] })),
    );

    await expect(handler({ accountId: "wallet-account-id" })).resolves.toBe(
      "1000000000000000000000",
    );
  });

  it("rejects when the estimate cannot be computed", async () => {
    const account = createFixtureAccount("01");
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(account.id);
    jest.mocked(resolveWalletApiMaxSpendable).mockResolvedValue(undefined);

    const handler = createAccountGetMaxSpendableHandler(
      getDepsFrom(makeHandlerDeps({ accounts: [account] })),
    );

    await expect(handler({ accountId: "wallet-account-id" })).rejects.toThrow(
      "account.getMaxSpendable failed",
    );
  });

  it("rejects when the wallet account id is unknown", async () => {
    jest.mocked(getAccountIdFromWalletAccountId).mockReturnValue(undefined);

    const handler = createAccountGetMaxSpendableHandler(getDepsFrom(makeHandlerDeps()));

    await expect(handler({ accountId: "missing" })).rejects.toThrow("accountId missing unknown");
  });
});
