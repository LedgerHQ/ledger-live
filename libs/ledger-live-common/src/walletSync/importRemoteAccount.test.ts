import { of, throwError } from "rxjs";
import type { Account } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { genAccount } from "../mock/account";
import { importRemoteAccount } from "./accounts";

const placeholderAccount = jest.fn();
jest.mock("../account-data/full-sync/placeholderAccount", () => ({
  placeholderAccount: (...args: unknown[]) => placeholderAccount(...args),
}));

const sync = jest.fn();
jest.mock("../bridge", () => ({
  getAccountBridge: () => Promise.resolve({ sync: (...args: unknown[]) => sync(...args) }),
}));

const descriptor = mockAddressAccountDescriptor();
const placeholder = genAccount("remote-placeholder", {
  currency: getCryptoCurrencyById("ethereum"),
});
const bridgeCache = {
  hydrateCurrency: jest.fn(() => Promise.resolve(null)),
  prepareCurrency: jest.fn(() => Promise.resolve(null)),
};
const options = { bridgeCache, blacklistedTokenIds: ["ethereum/erc20/usdt"] };

beforeEach(() => {
  placeholderAccount.mockReset().mockResolvedValue(placeholder);
  sync.mockReset();
});

describe("importRemoteAccount", () => {
  it("syncs the placeholder once, applying the bridge updates in order", async () => {
    const first = (a: Account) => ({ ...a, blockHeight: 1 });
    const second = (a: Account) => ({ ...a, blockHeight: a.blockHeight * 10 });
    sync.mockReturnValue(of(first, second));

    const account = await importRemoteAccount(descriptor, options);

    expect(account.blockHeight).toBe(10);
    expect(bridgeCache.prepareCurrency).toHaveBeenCalledWith(placeholder.currency);
    expect(sync).toHaveBeenCalledWith(
      placeholder,
      expect.objectContaining({ blacklistedTokenIds: ["ethereum/erc20/usdt"] }),
    );
  });

  it("hands the synced context to the placeholder, and ignores one it cannot read", async () => {
    sync.mockReturnValue(of());

    await importRemoteAccount(descriptor, options, { viewKey: "AViewKey1" });
    await importRemoteAccount(descriptor, options, { viewKey: 42 });

    expect(placeholderAccount).toHaveBeenNthCalledWith(1, descriptor, { viewKey: "AViewKey1" });
    expect(placeholderAccount).toHaveBeenNthCalledWith(2, descriptor, undefined);
  });

  it("rejects when the sync fails", async () => {
    sync.mockReturnValue(throwError(() => new Error("network down")));

    await expect(importRemoteAccount(descriptor, options)).rejects.toThrow("network down");
  });
});
