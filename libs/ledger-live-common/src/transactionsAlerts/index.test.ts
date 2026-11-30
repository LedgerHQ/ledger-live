import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account, ChainwatchNetwork } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getAccountBridge } from "../bridge/index";
import ChainwatchAccountManager from "./ChainwatchAccountManager";
import {
  createTransactionsAlertsAddressesTracker,
  getTransactionsAlertsAddressKey,
  flattenTransactionsAlertsAddresses,
  reconcileTransactionsAlertsAddresses,
} from ".";

jest.mock("./ChainwatchAccountManager");
jest.mock("../bridge/index", () => ({ getAccountBridge: jest.fn() }));

const MockedChainwatchAccountManager = jest.mocked(ChainwatchAccountManager);
const mockedGetAccountBridge = jest.mocked(getAccountBridge);
const avalanche = getCryptoCurrencyById("avalanche_c_chain");
const network: ChainwatchNetwork = {
  ledgerLiveId: avalanche.id,
  chainwatchId: "avax",
  nbConfirmations: 1,
};

const makeAccount = (id: string, freshAddress: string): Account => ({
  ...genAccount(id, { currency: avalanche }),
  freshAddress,
});
const makeAddress = (address: string) => ({ currencyId: avalanche.id, address });
const changed = (account: Account): Account => ({ ...account });

describe("getTransactionsAlertsAddressKey", () => {
  it("should lowercase hexadecimal addresses", () => {
    expect(getTransactionsAlertsAddressKey("ethereum", "0xAbCd")).toBe("ethereum:0xabcd");
  });

  it("should preserve case-sensitive addresses", () => {
    expect(getTransactionsAlertsAddressKey("solana", "AbCd")).toBe("solana:AbCd");
  });
});

describe("createTransactionsAlertsAddressesTracker", () => {
  let addressesToWatch: Record<string, string[] | Error> = {};
  const getAddressesToWatch = jest.fn((account: Account) => {
    const addresses = addressesToWatch[account.id];
    return addresses instanceof Error ? Promise.reject(addresses) : Promise.resolve(addresses);
  });
  const firstAccount = makeAccount("account-1", "0x01");
  const secondAccount = makeAccount("account-2", "0x02");

  beforeEach(() => {
    addressesToWatch = {};
    getAddressesToWatch.mockClear();
    jest.spyOn(console, "warn").mockImplementation(() => {});
    mockedGetAccountBridge.mockResolvedValue({
      getAddressesToWatch,
    } as unknown as Awaited<ReturnType<typeof getAccountBridge>>);
  });

  it("should return the addresses to watch of each account", async () => {
    addressesToWatch = { [firstAccount.id]: ["0x01", "0x0a"], [secondAccount.id]: ["0x02"] };

    await expect(
      createTransactionsAlertsAddressesTracker()([firstAccount, secondAccount]),
    ).resolves.toEqual({
      [firstAccount.id]: [makeAddress("0x01"), makeAddress("0x0a")],
      [secondAccount.id]: [makeAddress("0x02")],
    });
  });

  it("should only resolve the accounts that changed since the previous call", async () => {
    addressesToWatch = { [firstAccount.id]: ["0x01"], [secondAccount.id]: ["0x02"] };
    const track = createTransactionsAlertsAddressesTracker();
    await track([firstAccount, secondAccount]);
    getAddressesToWatch.mockClear();
    const updatedAccount = changed(secondAccount);

    await track([firstAccount, updatedAccount]);

    expect(getAddressesToWatch.mock.calls).toEqual([[updatedAccount]]);
  });

  it("should watch the fresh address of an account that cannot be resolved, then retry it", async () => {
    addressesToWatch = { [firstAccount.id]: new Error("corrupt wallet state") };
    const track = createTransactionsAlertsAddressesTracker();

    await expect(track([firstAccount])).resolves.toEqual({
      [firstAccount.id]: [makeAddress("0x01")],
    });
    addressesToWatch = { [firstAccount.id]: ["0x0a"] };
    await expect(track([firstAccount])).resolves.toEqual({
      [firstAccount.id]: [makeAddress("0x01"), makeAddress("0x0a")],
    });
  });

  it("should keep the watched addresses of an account that cannot be resolved anymore", async () => {
    addressesToWatch = { [firstAccount.id]: ["0x0a"] };
    const track = createTransactionsAlertsAddressesTracker();
    await track([firstAccount]);
    addressesToWatch = { [firstAccount.id]: new Error("corrupt wallet state") };

    await expect(track([changed(firstAccount)])).resolves.toEqual({
      [firstAccount.id]: [makeAddress("0x0a")],
    });
  });

  it("should keep the 100 addresses an account most recently stopped returning", async () => {
    const track = createTransactionsAlertsAddressesTracker();
    for (let index = 1; index <= 102; index += 1) {
      addressesToWatch = { [firstAccount.id]: ["0xa", `0x${index}`] };
      await track([changed(firstAccount)]);
    }
    addressesToWatch = { [firstAccount.id]: ["0xa", "0x1"] };

    const watched = await track([changed(firstAccount)]);

    expect(watched[firstAccount.id]).toHaveLength(102);
    expect(watched[firstAccount.id].slice(-2)).toEqual([makeAddress("0xa"), makeAddress("0x1")]);
    expect(watched[firstAccount.id]).not.toContainEqual(makeAddress("0x2"));
    expect(watched[firstAccount.id]).toContainEqual(makeAddress("0x3"));
  });

  it("should drop the addresses of removed accounts", async () => {
    addressesToWatch = { [firstAccount.id]: ["0x01"], [secondAccount.id]: ["0x02"] };
    const track = createTransactionsAlertsAddressesTracker();
    await track([firstAccount, secondAccount]);

    await expect(track([secondAccount])).resolves.toEqual({
      [secondAccount.id]: [makeAddress("0x02")],
    });
  });
});

describe("flattenTransactionsAlertsAddresses", () => {
  it("should return the addresses of the given accounts once", () => {
    const first = makeAccount("first", "0x01");
    const second = makeAccount("second", "0x02");

    expect(
      flattenTransactionsAlertsAddresses(
        {
          [first.id]: [makeAddress("0x01"), makeAddress("0xAB")],
          [second.id]: [makeAddress("0x02"), makeAddress("0xab")],
          removed: [makeAddress("0x03")],
        },
        [first, second],
      ).map(({ address }) => address.toLowerCase()),
    ).toEqual(["0x01", "0xab", "0x02"]);
  });
});

describe("reconcileTransactionsAlertsAddresses", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should reconcile every current address when accounts were already known locally", async () => {
    const accounts = [makeAccount("account-1", "0x01"), makeAccount("account-2", "0x02")];

    await reconcileTransactionsAlertsAddresses(
      "user-id",
      "https://chainwatch",
      [network],
      accounts.map(({ freshAddress }) => makeAddress(freshAddress)),
      accounts.map(({ freshAddress }) => makeAddress(freshAddress)),
    );

    const accountManager = jest.mocked(MockedChainwatchAccountManager.mock.instances[0]);
    expect(accountManager.setupChainwatchAccount).toHaveBeenCalledTimes(1);
    expect(accountManager.registerNewAddresses).toHaveBeenCalledWith(["0x01", "0x02"]);
    expect(accountManager.removeAddresses).toHaveBeenCalledWith([]);
  });

  it("should remove an old address when an account address changes", async () => {
    const previousAccount = makeAccount("account", "0x01");
    const currentAccount = makeAccount("account", "0x02");

    await reconcileTransactionsAlertsAddresses(
      "user-id",
      "https://chainwatch",
      [network],
      [makeAddress(currentAccount.freshAddress)],
      [makeAddress(previousAccount.freshAddress)],
    );

    const accountManager = jest.mocked(MockedChainwatchAccountManager.mock.instances[0]);
    expect(accountManager.registerNewAddresses).toHaveBeenCalledWith(["0x02"]);
    expect(accountManager.removeAddresses).toHaveBeenCalledWith(["0x01"]);
    expect(accountManager.removeAddresses.mock.invocationCallOrder[0]).toBeLessThan(
      accountManager.registerNewAddresses.mock.invocationCallOrder[0],
    );
  });

  it("should not remove an address that is still present under another account id", async () => {
    const previousAccount = makeAccount("previous-account", "0x01");
    const currentAccount = makeAccount("current-account", "0x01");

    await reconcileTransactionsAlertsAddresses(
      "user-id",
      "https://chainwatch",
      [network],
      [makeAddress(currentAccount.freshAddress)],
      [makeAddress(previousAccount.freshAddress)],
    );

    const accountManager = jest.mocked(MockedChainwatchAccountManager.mock.instances[0]);
    expect(accountManager.registerNewAddresses).toHaveBeenCalledWith(["0x01"]);
    expect(accountManager.removeAddresses).toHaveBeenCalledWith([]);
  });

  it("should reconcile a shared address only once", async () => {
    const firstAccount = makeAccount("first-account", "0x01");
    const secondAccount = makeAccount("second-account", "0x01");

    await reconcileTransactionsAlertsAddresses(
      "user-id",
      "https://chainwatch",
      [network],
      [makeAddress(firstAccount.freshAddress), makeAddress(secondAccount.freshAddress)],
      [],
    );

    const accountManager = jest.mocked(MockedChainwatchAccountManager.mock.instances[0]);
    expect(accountManager.registerNewAddresses).toHaveBeenCalledWith(["0x01"]);
  });

  it("should remove a shared address only once", async () => {
    const firstAccount = makeAccount("first-account", "0x01");
    const secondAccount = makeAccount("second-account", "0x01");
    jest
      .mocked(MockedChainwatchAccountManager.prototype.loadChainwatchAccount)
      .mockResolvedValueOnce({
        suffixes: ["0x01"],
        monitors: [],
        targets: [],
      });

    await reconcileTransactionsAlertsAddresses(
      "user-id",
      "https://chainwatch",
      [network],
      [],
      [makeAddress(firstAccount.freshAddress), makeAddress(secondAccount.freshAddress)],
    );

    const accountManager = jest.mocked(MockedChainwatchAccountManager.mock.instances[0]);
    expect(accountManager.removeAddresses).toHaveBeenCalledWith(["0x01"]);
  });

  it("should reject when an address cannot be registered", async () => {
    const error = new Error("Chainwatch unavailable");
    jest
      .mocked(MockedChainwatchAccountManager.prototype.registerNewAddresses)
      .mockRejectedValueOnce(error);

    await expect(
      reconcileTransactionsAlertsAddresses(
        "user-id",
        "https://chainwatch",
        [network],
        [makeAddress("0x01")],
        [],
      ),
    ).rejects.toBe(error);
  });

  it("should not recreate a missing account for removal-only reconciliation", async () => {
    jest
      .mocked(MockedChainwatchAccountManager.prototype.loadChainwatchAccount)
      .mockResolvedValueOnce(undefined);

    await reconcileTransactionsAlertsAddresses(
      "user-id",
      "https://chainwatch",
      [network],
      [],
      [makeAddress("0x01")],
    );

    const accountManager = jest.mocked(MockedChainwatchAccountManager.mock.instances[0]);
    expect(accountManager.setupChainwatchAccount).not.toHaveBeenCalled();
    expect(accountManager.registerNewChainwatchAccount).not.toHaveBeenCalled();
    expect(accountManager.removeAddresses).not.toHaveBeenCalled();
  });
});
