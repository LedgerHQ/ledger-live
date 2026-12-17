import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { CryptoCurrency, TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import {
  TokenCurrencyIdSchema,
  CryptoCurrencyIdSchema,
} from "@ledgerhq/ledger-wallet-framework/types";

import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";

import { APITransaction } from "./api/api-types";
import {
  buildSubAccounts,
  decodeTokenAssetId,
  decodeTokenCurrencyId,
  getTokenAssetId,
} from "./buildSubAccounts";
import { PaymentCredential } from "./types";

const POLICY_ID = "a".repeat(56);
const ASSET_NAME = "deadbeef";
const ASSET_ID = POLICY_ID + ASSET_NAME;
const PARENT_CURRENCY_ID = "cardano";
const TOKEN_CURRENCY_ID = `${PARENT_CURRENCY_ID}/native/${ASSET_ID}`;
const PAYMENT_KEY = "key";

const parentCurrency = { id: PARENT_CURRENCY_ID } as CryptoCurrency;

const tokenCurrency: TokenCurrency = {
  type: "TokenCurrency",
  id: TokenCurrencyIdSchema.parse(TOKEN_CURRENCY_ID),
  contractAddress: POLICY_ID,
  parentCurrencyId: CryptoCurrencyIdSchema.parse(PARENT_CURRENCY_ID),
  tokenType: "native",
  name: "Test Token",
  ticker: "TEST",
  delisted: false,
  disableCountervalue: false,
  units: [{ name: "Test Token", code: "TEST", magnitude: 0 }],
};

const accountCredentialsMap: Record<string, PaymentCredential> = {
  [PAYMENT_KEY]: { key: PAYMENT_KEY } as PaymentCredential,
};

function makeTxWithToken({
  hash,
  amount,
  direction,
  assetName = ASSET_NAME,
  timestamp = "2024-01-01T00:00:00.000Z",
}: {
  hash: string;
  amount: string;
  direction: "IN" | "OUT";
  assetName?: string;
  timestamp?: string;
}): APITransaction {
  const tokenEntry = {
    assetName,
    policyId: POLICY_ID,
    value: amount,
  };
  return {
    hash,
    fees: "0",
    blockHeight: 1,
    timestamp,
    certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
    inputs:
      direction === "OUT"
        ? [
            {
              index: 0,
              txId: "txIn",
              address: "addr",
              value: "0",
              tokens: [tokenEntry],
              paymentKey: PAYMENT_KEY,
            },
          ]
        : [],
    outputs:
      direction === "IN"
        ? [
            {
              address: "addr",
              value: "0",
              tokens: [tokenEntry],
              paymentKey: PAYMENT_KEY,
            },
          ]
        : [],
  };
}

describe("buildSubAccounts helpers", () => {
  describe("getTokenAssetId", () => {
    it("concatenates policyId and assetName", () => {
      expect(getTokenAssetId({ policyId: POLICY_ID, assetName: ASSET_NAME })).toBe(ASSET_ID);
    });

    it("returns just policyId when assetName is empty", () => {
      expect(getTokenAssetId({ policyId: POLICY_ID, assetName: "" })).toBe(POLICY_ID);
    });
  });

  describe("decodeTokenAssetId", () => {
    it("splits the asset id into 56-char policyId and remaining assetName", () => {
      expect(decodeTokenAssetId(ASSET_ID)).toEqual({
        policyId: POLICY_ID,
        assetName: ASSET_NAME,
      });
    });

    it("returns empty assetName when only the policyId is present", () => {
      expect(decodeTokenAssetId(POLICY_ID)).toEqual({
        policyId: POLICY_ID,
        assetName: "",
      });
    });
  });

  describe("decodeTokenCurrencyId", () => {
    it("splits the token currency id into its three segments", () => {
      expect(decodeTokenCurrencyId(TOKEN_CURRENCY_ID)).toEqual({
        parentCurrencyId: PARENT_CURRENCY_ID,
        type: "native",
        assetId: ASSET_ID,
      });
    });
  });
});

describe("buildSubAccounts", () => {
  let findTokenByAddressInCurrency: jest.Mock;

  beforeEach(() => {
    findTokenByAddressInCurrency = jest
      .fn()
      .mockImplementation(async (address: string, currencyId: string, identifier?: string) => {
        if (
          address === POLICY_ID &&
          currencyId === PARENT_CURRENCY_ID &&
          identifier === ASSET_NAME
        ) {
          return tokenCurrency;
        }
        return undefined;
      });

    setCryptoAssetsStore({
      findTokenById: async (id: string) => (id === TOKEN_CURRENCY_ID ? tokenCurrency : undefined),
      findTokenByAddressInCurrency,
      getTokensSyncHash: async () => "",
    });
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it("looks up tokens by (policyId, parentCurrencyId, assetName) via findTokenByAddressInCurrency", async () => {
    const tx = makeTxWithToken({ hash: "tx1", amount: "100", direction: "IN" });

    await buildSubAccounts({
      initialAccount: undefined,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [tx],
      tokens: [{ policyId: POLICY_ID, assetName: ASSET_NAME, amount: new BigNumber(100) }],
      accountCredentialsMap,
    });

    expect(findTokenByAddressInCurrency).toHaveBeenCalledWith(
      POLICY_ID,
      PARENT_CURRENCY_ID,
      ASSET_NAME,
    );
  });

  it("passes undefined (not an empty string) as token identifier when assetName is empty", async () => {
    const tx = makeTxWithToken({ hash: "tx1", amount: "100", direction: "IN", assetName: "" });

    await buildSubAccounts({
      initialAccount: undefined,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [tx],
      tokens: [{ policyId: POLICY_ID, assetName: "", amount: new BigNumber(100) }],
      accountCredentialsMap,
    });

    expect(findTokenByAddressInCurrency).toHaveBeenCalledWith(
      POLICY_ID,
      PARENT_CURRENCY_ID,
      undefined,
    );
  });

  it("skips tokens that are not supported by ledger-live", async () => {
    findTokenByAddressInCurrency.mockResolvedValue(undefined);

    const tx = makeTxWithToken({ hash: "tx1", amount: "100", direction: "IN" });
    const subAccounts = await buildSubAccounts({
      initialAccount: undefined,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [tx],
      tokens: [{ policyId: POLICY_ID, assetName: ASSET_NAME, amount: new BigNumber(100) }],
      accountCredentialsMap,
    });

    expect(subAccounts).toEqual([]);
  });

  it("matches the on-chain balance by decoding assetId from tokenCurrency.id", async () => {
    const tx = makeTxWithToken({ hash: "tx1", amount: "42", direction: "IN" });

    const subAccounts = await buildSubAccounts({
      initialAccount: undefined,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [tx],
      tokens: [{ policyId: POLICY_ID, assetName: ASSET_NAME, amount: new BigNumber(42) }],
      accountCredentialsMap,
    });

    expect(subAccounts).toHaveLength(1);
    expect(subAccounts[0].balance).toEqual(new BigNumber(42));
    expect(subAccounts[0].spendableBalance).toEqual(new BigNumber(42));
  });

  it.each([
    [false, true],
    [undefined, false],
  ])("sets hasFailed on token operations from status %s", async (status, hasFailed) => {
    const tokenEntry = { policyId: POLICY_ID, assetName: ASSET_NAME, value: "10" };
    const collateralReturnedToAnotherOwner: APITransaction = {
      status,
      hash: "tx1",
      fees: "2000000",
      blockHeight: 1,
      timestamp: "2024-01-01T00:00:00.000Z",
      certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
      inputs: [
        {
          index: 0,
          txId: "collateral",
          address: "addr",
          value: "5000000",
          tokens: [tokenEntry],
          paymentKey: PAYMENT_KEY,
        },
      ],
      outputs: [
        { address: "other-addr", value: "3000000", tokens: [tokenEntry], paymentKey: "other-key" },
      ],
    };

    const subAccounts = await buildSubAccounts({
      initialAccount: undefined,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [collateralReturnedToAnotherOwner],
      tokens: [],
      accountCredentialsMap,
    });

    expect(subAccounts[0].operations).toEqual([
      expect.objectContaining({ hash: "tx1", type: "OUT", value: new BigNumber(10), hasFailed }),
    ]);
  });

  it("refreshes the balance of an existing token account that gets no new operation", async () => {
    const existing = await buildSubAccounts({
      initialAccount: undefined,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [makeTxWithToken({ hash: "tx1", amount: "10", direction: "IN" })],
      tokens: [{ policyId: POLICY_ID, assetName: ASSET_NAME, amount: new BigNumber(10) }],
      accountCredentialsMap,
    });

    const subAccounts = await buildSubAccounts({
      initialAccount: { subAccounts: existing } as Account,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [],
      tokens: [],
      accountCredentialsMap,
    });

    expect(subAccounts).toEqual([
      expect.objectContaining({
        id: existing[0].id,
        balance: new BigNumber(0),
        spendableBalance: new BigNumber(0),
        operations: existing[0].operations,
      }),
    ]);
  });

  it("falls back to zero balance when no matching token balance is provided", async () => {
    const tx = makeTxWithToken({ hash: "tx1", amount: "10", direction: "IN" });

    const subAccounts = await buildSubAccounts({
      initialAccount: undefined,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [tx],
      tokens: [],
      accountCredentialsMap,
    });

    expect(subAccounts).toHaveLength(1);
    expect(subAccounts[0].balance).toEqual(new BigNumber(0));
  });

  it("keeps the fetched token operations older than the stored token history", async () => {
    const recent = makeTxWithToken({
      hash: "recent",
      amount: "10",
      direction: "IN",
      timestamp: "2024-02-01T00:00:00.000Z",
    });
    const older = makeTxWithToken({
      hash: "older",
      amount: "5",
      direction: "IN",
      timestamp: "2024-01-01T00:00:00.000Z",
    });
    const existing = await buildSubAccounts({
      initialAccount: undefined,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [recent],
      tokens: [{ policyId: POLICY_ID, assetName: ASSET_NAME, amount: new BigNumber(10) }],
      accountCredentialsMap,
    });

    const subAccounts = await buildSubAccounts({
      initialAccount: { subAccounts: existing } as Account,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [recent, older],
      tokens: [{ policyId: POLICY_ID, assetName: ASSET_NAME, amount: new BigNumber(15) }],
      accountCredentialsMap,
    });

    expect({
      hashes: subAccounts[0].operations.map(op => op.hash),
      operationsCount: subAccounts[0].operationsCount,
      creationDate: subAccounts[0].creationDate,
      keptReference: subAccounts[0].operations[0] === existing[0].operations[0],
    }).toEqual({
      hashes: ["recent", "older"],
      operationsCount: 2,
      creationDate: new Date("2024-01-01T00:00:00.000Z"),
      keptReference: true,
    });
  });

  it("drops the stored token operation of a transaction that now nets to zero", async () => {
    const stored = makeTxWithToken({ hash: "moved", amount: "5", direction: "OUT" });
    const existing = await buildSubAccounts({
      initialAccount: undefined,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [stored],
      tokens: [],
      accountCredentialsMap,
    });
    const movedToOwnedAddress: APITransaction = {
      ...stored,
      outputs: [{ ...stored.inputs[0], index: 0 } as APITransaction["outputs"][number]],
    };

    const subAccounts = await buildSubAccounts({
      initialAccount: { subAccounts: existing } as Account,
      parentAccountId: "parent-account-id",
      parentCurrency,
      newTransactions: [movedToOwnedAddress],
      tokens: [],
      accountCredentialsMap,
    });

    expect({
      before: existing[0].operations.map(op => op.type),
      after: subAccounts[0].operations.map(op => op.type),
    }).toEqual({ before: ["OUT"], after: [] });
  });
});
