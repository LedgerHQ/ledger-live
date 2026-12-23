import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { CryptoCurrency, TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import type { Account, TokenAccount } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { firstValueFrom } from "rxjs";
import {
  getAccount,
  getAccountDelegations,
  getAccountESDTTokens,
  getEGLDOperations,
  getESDTOperations,
  hasESDTTokens,
} from "./network";
import { MultiversXAccount } from "./network/dtos/multiversx-account";
import { SYNC_HASH } from "./constants";
import { getAccountShape, sync as syncAccount } from "./synchronisation";
import type { MultiversXOperation } from "./types";

jest.mock("./network");

const address = "erd1spyavw0956vq68xj8y4tenjpq2wd5a9p2c6j8gsz7ztyrnpxrruqzu66jx";
const token = {
  id: `elrond/esdt/${Buffer.from("USDC-c76f1f").toString("hex")}`,
  ticker: "USDC",
} as TokenCurrency;
const esdt = { identifier: "USDC-c76f1f", name: "USDC", balance: "100" };
const account = new MultiversXAccount(new BigNumber(0), 0, false, 1);
const timestamp = 1700000000;
const failedOperation = {
  id: "tokenAccount-h-failed-OUT",
  hash: "h-failed",
  value: new BigNumber(0),
  fee: new BigNumber(50000),
  date: new Date(timestamp * 1000),
  hasFailed: true,
} as unknown as MultiversXOperation;
const tokenAccount = {
  token,
  type: "TokenAccount",
  id: "tokenAccount",
  balance: new BigNumber(100),
  operations: [{ ...failedOperation, hasFailed: undefined }],
  pendingOperations: [],
} as unknown as TokenAccount;
const parentOperation = {
  ...failedOperation,
  id: "account-h-failed-FEES",
  subOperations: tokenAccount.operations,
} as MultiversXOperation;
const storedAccount = { subAccounts: [tokenAccount] } as Account;
const currency = { id: "elrond" } as CryptoCurrency;
const syncConfig = { paginationConfig: {}, blacklistedTokenIds: [] };

function sync(initialAccount: Account) {
  return getAccountShape(
    {
      address,
      initialAccount,
      currency,
      derivationMode: "",
    } as Parameters<typeof getAccountShape>[0],
    syncConfig,
  );
}

async function applySync(initialAccount: Account) {
  const initial = initialAccount as Parameters<typeof syncAccount>[0];
  const updater = await firstValueFrom(syncAccount(initial, syncConfig));
  return updater(initial);
}

describe("getAccountShape", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(getAccount).mockResolvedValue(account);
    jest.mocked(getAccountDelegations).mockResolvedValue([]);
    jest.mocked(getEGLDOperations).mockResolvedValue([]);
    jest.mocked(hasESDTTokens).mockResolvedValue(true);
    jest.mocked(getAccountESDTTokens).mockResolvedValue([esdt]);
    jest.mocked(getESDTOperations).mockResolvedValue([failedOperation]);

    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: jest.fn().mockResolvedValue(token),
      getTokensSyncHash: async () => "",
    });
  });

  it("re-reads the stored ESDT history when no sync hash is stored", async () => {
    const shape = await sync(storedAccount);
    const operations = shape.subAccounts?.[0].operations;

    expect(getESDTOperations).toHaveBeenCalledTimes(1);
    expect(getESDTOperations).toHaveBeenCalledWith("tokenAccount", address, "USDC-c76f1f", 0);
    expect(operations).toEqual([expect.objectContaining({ hasFailed: true })]);
    expect(shape.syncHash).toBe(SYNC_HASH);
  });

  it("reads only new ESDT history once the sync hash is stored", async () => {
    const first = await sync(storedAccount);
    await sync({ ...storedAccount, ...first } as Account);

    expect(getESDTOperations).toHaveBeenCalledTimes(2);
    expect(getESDTOperations).toHaveBeenNthCalledWith(
      2,
      "tokenAccount",
      address,
      "USDC-c76f1f",
      timestamp,
    );
  });

  it("rebuilds the history of an account the generic bridge synced", async () => {
    const accountId = `js:2:elrond:${address}:`;

    const legacyTokenSend = {
      ...failedOperation,
      id: `${accountId}-h-send-OUT`,
      hash: "h-send",
      subOperations: [],
    } as MultiversXOperation;

    const genericTokenSend = { ...legacyTokenSend, id: `${accountId}-h-send-FEES` };
    const genericOnlyRow = { ...legacyTokenSend, id: `${accountId}-h-fees-FEES`, hash: "h-fees" };
    jest.mocked(getEGLDOperations).mockResolvedValue([legacyTokenSend]);

    const shape = await sync({
      ...storedAccount,
      syncHash: "generic-hash",
      operations: [genericTokenSend, genericOnlyRow],
    } as Account);

    expect(getEGLDOperations).toHaveBeenCalledTimes(1);
    expect(getEGLDOperations).toHaveBeenCalledWith(accountId, address, 0, expect.anything());
    expect(shape.operations?.map(op => op.id)).toEqual([legacyTokenSend.id]);
  });

  it("keeps the corrected token operations on the stored parent operations", async () => {
    const synced = await applySync({
      ...storedAccount,
      id: `js:2:elrond:${address}:`,
      currency,
      freshAddress: address,
      derivationMode: "",
      operations: [parentOperation],
      pendingOperations: [],
    });

    expect(synced.subAccounts?.[0].operations).toEqual([
      expect.objectContaining({ hasFailed: true }),
    ]);
    expect(synced.operations[0].subOperations).toEqual([
      expect.objectContaining({ hasFailed: true }),
    ]);
  });
});
