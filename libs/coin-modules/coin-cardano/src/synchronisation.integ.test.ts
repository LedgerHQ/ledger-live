import { getSyncHash } from "@ledgerhq/ledger-wallet-framework/account/index";
import type { GetAccountShape } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import network from "@ledgerhq/live-network/network";
import BigNumber from "bignumber.js";
import type { APITransaction } from "./api/api-types";
import { cardanoCoinConfig, createMockContext } from "./fixtures/config";
import { getProtocolParamsFixture } from "./fixtures/protocolParams";
import { getBipPath, getCredentialKey, getExtendedPublicKeyFromHex } from "./logic";
import type { CardanoSigner } from "./signer";
import { makeGetAccountShape } from "./synchronisation";
import {
  CARDANO_UTXO_MODEL_VERSION,
  CardanoAccount,
  PaymentChain,
  type PaymentCredential,
} from "./types";

jest.mock("@ledgerhq/live-network/network", () => ({ __esModule: true, default: jest.fn() }));

const xpub =
  "2b7203eaac6970424a3c03c6523d73d5c5c8608bbdb2da6cac0fa818a550070226ff4d533833edaf32c8153559089195376128ae9f533a5e89fc4c256a50f6df";

const credentialAt = (chain: PaymentChain, index: number): PaymentCredential => {
  const { key, path } = getCredentialKey(
    getExtendedPublicKeyFromHex(xpub),
    getBipPath({ account: 0, chain, index }),
  );
  return { isUsed: false, key, path };
};
const externalKey = (index: number) => credentialAt(PaymentChain.external, index).key;

const NOT_OURS = "f".repeat(56);

const transaction = (
  fields: Pick<APITransaction, "hash" | "blockHeight"> & {
    inputs?: Array<{ paymentKey: string; txId: string; value: string }>;
    outputs: Array<{ paymentKey: string; value: string }>;
  },
): APITransaction => ({
  fees: "200000",
  hash: fields.hash,
  timestamp: "2026-01-01T00:00:00.000Z",
  blockHeight: fields.blockHeight,
  inputs: (fields.inputs ?? [{ paymentKey: NOT_OURS, txId: "external", value: "50000000" }]).map(
    input => ({ ...input, index: 0, address: "addr_in", tokens: [] }),
  ),
  outputs: fields.outputs.map(output => ({ ...output, address: "addr_out", tokens: [] })),
  certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
});

const lastTransaction = transaction({
  hash: "last",
  blockHeight: 1000,
  outputs: [{ paymentKey: externalKey(0), value: "3000000" }],
});
const transactionTouchingOldAndNewAddresses = transaction({
  hash: "both",
  blockHeight: 950,
  inputs: [{ paymentKey: externalKey(0), txId: "previous", value: "10000000" }],
  outputs: [
    { paymentKey: externalKey(25), value: "9000000" },
    { paymentKey: NOT_OURS, value: "800000" },
  ],
});
const oldTransactionOnNewAddress = transaction({
  hash: "old",
  blockHeight: 100,
  outputs: [{ paymentKey: externalKey(25), value: "7000000" }],
});

const FLOOR = 911;
const requestedFloors: Array<{ keys: Array<string>; floor: number }> = [];

const fakeIndexer = (indexedTransactions: Array<APITransaction>) => {
  jest.mocked(network).mockImplementation((async ({ url, data }: any) => {
    if (url.endsWith("/v1/transaction")) {
      requestedFloors.push({ keys: data.paymentKeys, floor: data.blockHeight });
      const transactions =
        data.pageNo === 1
          ? indexedTransactions.filter(
              tx =>
                tx.blockHeight >= data.blockHeight &&
                [...tx.inputs, ...tx.outputs].some(io => data.paymentKeys.includes(io.paymentKey)),
            )
          : [];
      return { data: { pageNo: data.pageNo, limit: 1000, blockHeight: 1000, transactions } };
    }
    if (url.endsWith("/v1/network/info")) {
      return { data: { protocolParams: getProtocolParamsFixture() } };
    }
    return { data: {} };
  }) as any);
};

const syncAccountWhoseRangeGrew = async () => {
  const currency = getCryptoCurrencyById("cardano");
  const signerContext: SignerContext<CardanoSigner> = <T>(
    _: string,
    fn: (signer: CardanoSigner) => Promise<T>,
  ) => fn({} as CardanoSigner);
  const shape: GetAccountShape<CardanoAccount> = makeGetAccountShape(
    signerContext,
    createMockContext(() => ({ ...cardanoCoinConfig, keychainObservableRange: 30 })),
  );
  const storedExternalCredentials = Array.from({ length: 21 }, (_, index) => ({
    ...credentialAt(PaymentChain.external, index),
    isUsed: index === 0,
  }));
  const initialAccount = {
    xpub,
    syncHash: await getSyncHash("cardano", undefined),
    operations: [{ id: "last", hash: "last", blockHeight: 1000, date: new Date(2026, 0, 1) }],
    cardanoResources: {
      utxos: [],
      externalCredentials: storedExternalCredentials,
      internalCredentials: [],
      utxoModelVersion: CARDANO_UTXO_MODEL_VERSION,
    },
  } as unknown as CardanoAccount;

  return shape(
    {
      currency,
      address: "",
      index: 0,
      initialAccount,
      derivationPath: "1852'/1815'/0'/0/0",
      derivationMode: "cardano",
      deviceId: "device",
    },
    { paginationConfig: {} },
  );
};

describe("synchronisation — the address range grew on an already synced account", () => {
  beforeAll(() => {
    setCryptoAssetsStore({
      findTokenById: async () => undefined,
      findTokenByAddressInCurrency: async () => undefined,
      getTokensSyncHash: jest.fn().mockResolvedValue("hash"),
    } as any);
  });

  beforeEach(() => {
    requestedFloors.length = 0;
    fakeIndexer([
      lastTransaction,
      transactionTouchingOldAndNewAddresses,
      oldTransactionOnNewAddress,
    ]);
  });

  it("scans the stored addresses from the floor", async () => {
    await syncAccountWhoseRangeGrew();

    expect(requestedFloors.find(({ keys }) => keys.includes(externalKey(0)))?.floor).toBe(FLOOR);
  });

  it("keeps in the history a transaction older than the floor found on a new address", async () => {
    const account = await syncAccountWhoseRangeGrew();

    expect((account.operations ?? []).map(({ hash }) => hash).sort()).toEqual([
      "both",
      "last",
      "old",
    ]);
  });

  it("lists each operation once", async () => {
    const account = await syncAccountWhoseRangeGrew();

    const ids = (account.operations ?? []).map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("counts the funds of the new address in the balance and the utxos", async () => {
    const account = await syncAccountWhoseRangeGrew();

    const utxos = (account as CardanoAccount).cardanoResources?.utxos ?? [];
    expect(utxos.map(({ hash, index }) => `${hash}#${index}`).sort()).toEqual([
      "both#0",
      "last#0",
      "old#0",
    ]);
    expect(account.balance).toEqual(new BigNumber(19000000));
  });

  it("marks the new address as used", async () => {
    const account = await syncAccountWhoseRangeGrew();

    const credentials = (account as CardanoAccount).cardanoResources?.externalCredentials ?? [];
    expect(credentials.find(({ path }) => path.index === 25)?.isUsed).toBe(true);
  });
});
