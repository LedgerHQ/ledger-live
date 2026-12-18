import { configureStore } from "@reduxjs/toolkit";
import { accountDataExtra, createAccountDataRouter } from "@domain/api-account-data";
import {
  broadcastSend,
  estimateSendFees,
  prepareSend,
  releaseSend,
  signSend,
  type SendSignEvent,
  type SigningDevice,
} from "@domain/api-account-transaction";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import { AccountDescriptorSchema } from "@domain/entity-account-descriptor";
import {
  accountOperationsSlice,
  accountPendingOperationsSlice,
} from "@domain/entity-account-operation";
import { SendRequestSchema } from "@domain/entity-account-transaction";
import { createMemoryAccountStores, type AccountStoresOf } from "@features/platform-coin-modules";
import {
  createMemoryHistoryStore,
  createMemoryStateStore,
  type AccountModuleApi,
} from "@ledgerhq/account-module-framework";
import type { SingleAddressCoinModule } from "@ledgerhq/account-module-single-address";
import type { UtxoCoinModuleApi } from "@ledgerhq/account-module-utxo";
import { withDefaults } from "@ledgerhq/coin-module-framework/api/index";
import type { Context, CurrencyConfig } from "@ledgerhq/coin-module-framework/config";
import { lastValueFrom, toArray } from "rxjs";
import { registerAllCoins } from "../../coin-modules/load-all-coins";
import { createLocalEvmApi } from "../../families/evm/coinModuleApi";
import {
  createCoinModuleSource,
  type CoinModuleAccountDataSource,
  createAccountModuleHost as createHost,
  type AccountModuleHostOptions,
} from "@features/platform-account-source-coin-module";
import {
  accountModuleHostPorts,
  type AccountModuleHostPortsOptions,
} from "./accountModuleHostPorts";

function createAccountModuleHost({
  loadsUtxoCoinModule,
  createSingleAddressCoinModule,
  getContext,
  ...options
}: Omit<AccountModuleHostOptions, "ports"> & AccountModuleHostPortsOptions = {}) {
  return createHost({
    ...options,
    ports: accountModuleHostPorts({
      loadsUtxoCoinModule,
      createSingleAddressCoinModule,
      getContext,
    }),
  });
}

registerAllCoins();

const ETH_ADDRESS = "0x1111111111111111111111111111111111111111";
const BTC_XPUB =
  "xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz";
const TEZOS_ADDRESS = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";
const STELLAR_ADDRESS = "GAT4LBXYJGJJJRSNK74NPFLO55CDDXSYVMQODSEAAH3M6EY4S7LPH5GV";

const ethDescriptor = AccountDescriptorSchema.parse({
  purpose: "account",
  version: "2",
  type: "address",
  network: "ethereum",
  key: ETH_ADDRESS,
  path: "m/44h/60h/0h/0/0",
});

const btcDescriptor = AccountDescriptorSchema.parse({
  purpose: "account",
  version: "2",
  type: "utxo",
  network: "bitcoin",
  key: BTC_XPUB,
  path: "m/84h/0h/0h",
});

const evmListOperations = jest.fn();

function createStubbedEvmCoinModule(): SingleAddressCoinModule {
  const realEvm = withDefaults(createLocalEvmApi());
  return {
    ...realEvm,
    lastBlock: async () => ({
      height: 21_000_000,
      hash: "0xblock21m",
      time: new Date("2026-12-09T09:00:00.000Z"),
    }),
    getBalance: async () => [
      {
        value: 2_500_000_000_000_000_000n,
        asset: { type: "native" as const },
      },
    ],
    listOperations: async (_ctx: unknown, _address: string, options: unknown) => {
      evmListOperations(options);
      return {
        items: [
          {
            id: "0xtx1-0",
            type: "IN",
            value: 2_500_000_000_000_000_000n,
            asset: { type: "native" as const },
            senders: ["0x2222222222222222222222222222222222222222"],
            recipients: [ETH_ADDRESS],
            tx: {
              hash: "0xtx1",
              fees: 21_000_000_000_000n,
              block: {
                height: 20_999_999,
                hash: "0xblock20999999",
                time: new Date("2026-12-09T08:55:00.000Z"),
              },
              date: new Date("2026-12-09T08:55:00.000Z"),
              failed: false,
            },
          },
        ],
      };
    },
    getNextSequence: async () => 7n,
    estimateFees: async (_ctx: unknown, intent: { feesStrategy?: string }) => ({
      value:
        intent.feesStrategy === "fast"
          ? 42_000_000_000_000n
          : intent.feesStrategy === "slow"
            ? 15_000_000_000_000n
            : 21_000_000_000_000n,
    }),
    validateIntent: async (_ctx: unknown, intent: { amount: bigint }) => ({
      errors: {},
      warnings: {},
      estimatedFees: 21_000_000_000_000n,
      amount: intent.amount,
      totalSpent: intent.amount + 21_000_000_000_000n,
    }),
    craftTransaction: async () => ({ transaction: "0xunsigned-evm-tx" }),
    combine: async (_ctx: unknown, tx: string, sigs: string[]) => `${tx}:sig:${sigs[0]}`,
    broadcast: async () => "0xoptimistic-tx-hash",
  } as unknown as SingleAddressCoinModule;
}

function createFakeUtxoCoinModule(derivationPaths: string[] = []): UtxoCoinModuleApi {
  return {
    deriveAddress: async (_ctx, req) => {
      derivationPaths.push(req.derivationPath);
      return `bc1qtest-${req.chain}-${req.index}`;
    },
    lastBlock: async () => ({
      height: 870_000,
      hash: "0xbtcblock-870000",
      time: new Date("2026-12-09T09:00:00.000Z"),
    }),
    getBlockInfo: async (_ctx, height) => ({
      height,
      hash: `0xbtcblock-${height}`,
      time: new Date("2026-12-09T08:50:00.000Z"),
    }),
    listOperations: async (_ctx, address) => {
      if (address !== "bc1qtest-0-0") return { items: [] };
      return {
        items: [
          {
            id: "btctx1-in",
            type: "IN",
            value: 150_000n,
            asset: { type: "native" },
            senders: ["bc1qexternal"],
            recipients: ["bc1qtest-0-0"],
            tx: {
              hash: "btctx1",
              block: {
                height: 869_999,
                hash: "0xbtcblock-869999",
                time: new Date("2026-12-09T08:50:00.000Z"),
              },
              date: new Date("2026-12-09T08:50:00.000Z"),
              fees: 1_500n,
              feesPayer: "bc1qexternal",
              failed: false,
              holdings: {
                inputs: [{ address: "bc1qexternal", value: 151_500n }],
                outputs: [{ holdingId: "btctx1:0", address: "bc1qtest-0-0", value: 150_000n }],
              },
            },
          } as never,
        ],
      };
    },
    listPendingOperations: async () => [],
    getTransaction: async () => {
      throw new Error("not used");
    },
    estimateFees: async () => ({ value: 1_200n }),
    validateIntent: async (_ctx, intent) => ({
      errors: {},
      warnings: {},
      estimatedFees: 1_200n,
      amount: intent.amount,
      totalSpent: intent.amount + 1_200n,
    }),
    craftTransaction: async () => ({
      transaction: "0xunsigned-btc-tx",
      details: {
        inputs: ["btctx1-0"],
        fee: 1_200n,
        amount: 50_000n,
        senders: ["bc1qtest-0-0"],
        recipients: ["bc1qrecipient"],
        replaceable: true,
      },
    }),
    combine: async (_ctx, tx, sigs) => `${tx}:sig:${sigs[0]}`,
    broadcast: async () => "btctx-optimistic",
  };
}

const dummyContext = (): Context<CurrencyConfig> => ({
  config: async () => ({
    status: { type: "active" },
    name: "Test",
    unit: { code: "TST", name: "TST", magnitude: 8 },
  }),
  logger: () => undefined,
});

const device = { sessionId: "session", compatDeviceId: "device" } as unknown as SigningDevice;

const fakeSigner = (signature: string) => async () => ({ signatures: [signature] });

const storeWith = (source: CoinModuleAccountDataSource) =>
  configureStore({
    reducer: {
      accountOperations: accountOperationsSlice.reducer,
      accountPendingOperations: accountPendingOperationsSlice.reducer,
    },
    middleware: getDefault =>
      getDefault({
        thunk: { extraArgument: accountDataExtra([source]) },
        serializableCheck: false,
      }),
  });

const signedOf = (events: SendSignEvent[]) => {
  const last = events.at(-1);
  if (last?.type !== "signed") throw new Error("Not signed");
  return last.signed;
};

const writtenIn = async (storesOf: AccountStoresOf, accountUUID: string) => {
  const { state, history } = storesOf(accountUUID);
  return JSON.stringify([await state.get(), await history.list()], (_key, value) =>
    typeof value === "bigint" ? value.toString() : value,
  );
};

const zcashDescriptor = AccountDescriptorSchema.parse({
  purpose: "account",
  version: "2",
  type: "utxo",
  network: "zcash",
  key: BTC_XPUB,
  path: "m/44h/133h/0h",
});

function createZcashModule(seenSecrets: unknown[]): AccountModuleApi {
  return {
    getBalances: async (_ctx, account) => {
      seenSecrets.push((account as { secrets?: unknown }).secrets);
      await account.state.put({ version: 1, data: { syncedHeight: 2_700_000 } });
      await account.history.upsert([
        {
          id: "zcash-note-1",
          hash: "zcashtx1",
          type: "IN",
          value: 750_000_000n,
          fee: 0n,
          asset: { type: "native" },
          senders: [],
          recipients: ["u1shieldedaddress"],
          block: { height: 2_699_999, hash: "zblock", time: new Date("2026-12-09T08:00:00Z") },
          date: new Date("2026-12-09T08:00:00Z"),
          failed: false,
        },
      ]);
      return { value: [{ value: 750_000_000n, asset: { type: "native" } }] };
    },
    listOperations: async () => ({ value: { items: [] } }),
    getPendingOperations: async () => ({ value: [] }),
    getStakes: async () => ({ value: [] }),
    getAddresses: async () => ({ value: [] }),
    getFreshAddress: async () => ({
      value: { address: "t1transparent0", derivationPath: "44'/133'/0'/0/0", index: 0 },
    }),
    getFreshAddresses: async () => ({ value: [] }),
    readBatch: async () => ({ value: {} }),
    estimateFees: async () => ({ value: 10_000n }),
    validateIntent: async (_ctx, _acc, intent) => ({
      errors: {},
      warnings: {},
      estimatedFees: 10_000n,
      amount: intent.amount,
      totalSpent: intent.amount + 10_000n,
    }),
    estimateMaxSpendable: async () => 749_990_000n,
    craftTransaction: async () => ({ transaction: "0xzcash", operation: {} as never }),
    combine: async () => "0xzcash-signed",
    broadcast: async () => ({ hash: "0xzcash-tx" }) as never,
  };
}

const zcashHost = (
  storesOf: AccountStoresOf,
  seenSecrets: unknown[],
  secretsOf: (uuid: string) => Record<string, unknown> | undefined,
) =>
  createAccountModuleHost({
    storesOf,
    secretsOf,
    customAccountModules: {
      zcash: {
        module: createZcashModule(seenSecrets),
        supportsUtxo: true,
        getShieldedAddress: async () => ({
          address: "u1shieldedaddress",
          derivationPath: "32'/133'/0'",
          index: 0,
        }),
      },
    },
    getContext: () => dummyContext(),
  });

describe("createAccountModuleHost end-to-end with AccountDataRouter and AccountModuleApi", () => {
  beforeEach(() => evmListOperations.mockClear());

  it("routes the EVM reads and the send directly through AccountModuleApi", async () => {
    const host = createAccountModuleHost({
      servesOperations: true,
      createSingleAddressCoinModule: () => createStubbedEvmCoinModule(),
      getContext: () => dummyContext(),
      signerOf: () => fakeSigner("0xdevicesig"),
    });
    const source = createCoinModuleSource(host);
    const router = createAccountDataRouter([source]);

    const [balanceAnswer, receiveAnswer] = await Promise.all([
      router.read("balance", ethDescriptor),
      router.read("receive", ethDescriptor),
    ]);

    expect(balanceAnswer.sourceId).toBe("coin-module");
    expect(balanceAnswer.data).toEqual([
      {
        assetId: "ethereum",
        balance: "2500000000000000000",
        spendableBalance: "2500000000000000000",
      },
    ]);
    expect(receiveAnswer.data.address).toBe(ETH_ADDRESS);

    const store = storeWith(source);
    const request = SendRequestSchema.parse({
      assetId: "ethereum",
      recipient: "0x3333333333333333333333333333333333333333",
      amount: "100000000000000000",
    });
    const estimates = await store.dispatch(
      estimateSendFees(ethDescriptor, request, ["slow", "medium", "fast"]),
    );
    expect(estimates.map(e => [e.strategy, e.fees])).toEqual([
      ["slow", "15000000000000"],
      ["medium", "21000000000000"],
      ["fast", "42000000000000"],
    ]);

    const prepared = await store.dispatch(prepareSend(ethDescriptor, request));
    expect(prepared.sourceId).toBe("coin-module");
    const signed = signedOf(
      await lastValueFrom(store.dispatch(signSend(prepared))(device).pipe(toArray())),
    );
    const broadcasted = await store.dispatch(broadcastSend(prepared, signed));
    expect(broadcasted.hash).toBe("0xoptimistic-tx-hash");

    const accountUUID = computeAccountUUID(ethDescriptor);
    expect(
      store.getState().accountPendingOperations[accountUUID]?.map(op => [op.hash, op.confirmed]),
    ).toEqual([["0xoptimistic-tx-hash", false]]);

    const opsAnswer = await router.read("operations", ethDescriptor);
    expect(opsAnswer.data.operations.map(op => [op.hash, op.confirmed, op.type])).toEqual([
      ["0xoptimistic-tx-hash", false, "OUT"],
      ["0xtx1", true, "IN"],
    ]);
  });

  it("leaves the operations of an address-based account to FullSync unless asked to serve them", () => {
    const options = {
      createSingleAddressCoinModule: () => createStubbedEvmCoinModule(),
      getContext: () => dummyContext(),
    };
    expect(createAccountModuleHost(options).servesOperations?.(ethDescriptor)).toBe(false);
    expect(
      createAccountModuleHost({ ...options, servesOperations: true }).servesOperations?.(
        ethDescriptor,
      ),
    ).toBe(true);
  });

  it("serves the address-based currencies whatever the flag, and the UTXO modules only while it is on", () => {
    let enabled = false;
    const host = createAccountModuleHost({
      utxoCoinModules: { bitcoin: createFakeUtxoCoinModule() },
      isEnabled: () => enabled,
    });
    expect(host.isCurrencySupported("ethereum")).toBe(true);
    expect(host.supportsUtxo?.("bitcoin")).toBe(false);

    enabled = true;
    expect(host.supportsUtxo?.("bitcoin")).toBe(true);
  });

  it("hands its UTXO module to the legacy bridge while the source flag is off", async () => {
    const host = createAccountModuleHost({
      utxoCoinModules: { bitcoin: createFakeUtxoCoinModule() },
      isEnabled: () => false,
    });

    expect(host.supportsUtxo?.("bitcoin")).toBe(false);
    expect(await host.getAccountModule("bitcoin")).toBeDefined();
  });

  it("exposes the stores it is given to every writer", () => {
    const storesOf = createMemoryAccountStores();
    const host = createAccountModuleHost({ storesOf });

    expect(host.storesOf).toBe(storesOf);
  });

  it("leaves a staking listing longer than 20 pages to the next source", async () => {
    const getStakes = jest.fn(
      async (_ctx: unknown, _address: string, options?: { cursor?: string }) => ({
        items: [],
        next: String(Number(options?.cursor ?? 0) + 1),
      }),
    );
    const host = createAccountModuleHost({
      createSingleAddressCoinModule: () =>
        ({ ...createStubbedEvmCoinModule(), getStakes }) as unknown as SingleAddressCoinModule,
      getContext: () => dummyContext(),
    });
    const binding = await host.getAccountModule("tezos");
    if (!binding?.servesStaking) throw new Error("No staking binding");
    const account = {
      descriptor: {
        network: "tezos",
        index: 0,
        key: "tz1address",
        derivationPath: "44'/1729'/0'/0'",
      },
      state: createMemoryStateStore(),
      history: createMemoryHistoryStore([]),
    };
    await expect(
      binding.module.getStakes(binding.context, account, { refresh: true }),
    ).rejects.toMatchObject({ name: "AccountDataNotServedError" });
    expect(getStakes).toHaveBeenCalledTimes(20);
  });

  it("leaves a staking listing whose cursors cycle to the next source", async () => {
    const next: Record<string, string> = { "": "a", a: "b", b: "a" };
    const getStakes = jest.fn(
      async (_ctx: unknown, _address: string, options?: { cursor?: string }) => ({
        items: [],
        next: next[options?.cursor ?? ""],
      }),
    );
    const host = createAccountModuleHost({
      createSingleAddressCoinModule: () =>
        ({ ...createStubbedEvmCoinModule(), getStakes }) as unknown as SingleAddressCoinModule,
      getContext: () => dummyContext(),
    });
    const tezosDescriptor = AccountDescriptorSchema.parse({
      purpose: "account",
      version: "2",
      type: "address",
      network: "tezos",
      key: TEZOS_ADDRESS,
      path: "m/44h/1729h/0h/0h",
    });

    await expect(
      createCoinModuleSource(host).read!.staking!(
        {
          accountUUID: computeAccountUUID(tezosDescriptor),
          descriptor: tezosDescriptor,
        },
        undefined,
      ),
    ).rejects.toMatchObject({ name: "AccountDataNotServedError" });
    expect(getStakes).toHaveBeenCalledTimes(3);
  });

  it("reads the balance and the staking of one account at the same time", async () => {
    let releaseBalance: () => void = () => undefined;
    const balanceHeld = new Promise<void>(resolve => {
      releaseBalance = resolve;
    });
    const getStakes = jest.fn(async () => ({ items: [] }));
    const host = createAccountModuleHost({
      createSingleAddressCoinModule: () =>
        ({
          ...createStubbedEvmCoinModule(),
          getBalance: async () => {
            await balanceHeld;
            return [{ value: 1n, asset: { type: "native" as const } }];
          },
          getStakes,
        }) as unknown as SingleAddressCoinModule,
      getContext: () => dummyContext(),
    });
    const binding = await host.getAccountModule("stellar");
    if (!binding?.servesStaking || binding.servesBalance === false) {
      throw new Error("No balance and staking binding");
    }
    const stellarDescriptor = AccountDescriptorSchema.parse({
      purpose: "account",
      version: "2",
      type: "address",
      network: "stellar",
      key: STELLAR_ADDRESS,
      path: "m/44h/148h/0h",
    });
    const target = {
      accountUUID: computeAccountUUID(stellarDescriptor),
      descriptor: stellarDescriptor,
    };
    const source = createCoinModuleSource(host);

    const balance = source.read!.balance!(target, undefined);
    await expect(source.read!.staking!(target, undefined)).resolves.toBeDefined();
    releaseBalance();
    await expect(balance).resolves.toBeDefined();
  });

  it("reads the balance of an account whose path maps to no derivation mode", async () => {
    const balanceSubjects: string[] = [];
    const host = createAccountModuleHost({
      createSingleAddressCoinModule: () =>
        ({
          ...createStubbedEvmCoinModule(),
          getBalance: async (_ctx: unknown, address: string) => {
            balanceSubjects.push(address);
            return [{ value: 7n, asset: { type: "native" as const } }];
          },
        }) as unknown as SingleAddressCoinModule,
      getContext: () => dummyContext(),
    });
    const unknownPathDescriptor = AccountDescriptorSchema.parse({
      purpose: "account",
      version: "2",
      type: "address",
      network: "ethereum",
      key: ETH_ADDRESS,
      path: "m/44h/60h/7h/9h/9h/9h",
    });

    await createCoinModuleSource(host).read!.balance!(
      {
        accountUUID: computeAccountUUID(unknownPathDescriptor),
        descriptor: unknownPathDescriptor,
      },
      undefined,
    );

    expect(balanceSubjects).toEqual([ETH_ADDRESS]);
  });

  it("reads no balance of a currency whose funds sit in staking positions", async () => {
    const binding = await createAccountModuleHost().getAccountModule("tezos");
    expect(binding?.servesBalance).toBe(false);
  });

  it("never asks the coin module for more operations than its family's page size", async () => {
    const host = createAccountModuleHost({
      servesOperations: true,
      createSingleAddressCoinModule: () => createStubbedEvmCoinModule(),
      getContext: () => dummyContext(),
    });
    await createAccountDataRouter([createCoinModuleSource(host)]).read("operations", ethDescriptor);
    expect(evmListOperations).toHaveBeenCalled();
    for (const [options] of evmListOperations.mock.calls) {
      expect(options).toMatchObject({ limit: 100 });
    }
  });

  it("reads a public-key family at the address its key gives, and leaves its receive to another source", async () => {
    const tonPublicKey = "86196cb40cd25e9e696bc808e3f2c074ce0b39f2a2a9d482a68eafef86e4a060";
    const tonAddress = "UQCOvQLYvTcbi5tL9MaDNzuVl3-J3vATimNm9yO5XPafLfV4";
    const tonDescriptor = AccountDescriptorSchema.parse({
      purpose: "account",
      version: "2",
      type: "address",
      network: "ton",
      key: tonPublicKey,
      path: "m/44h/607h/0h/0h/0h/0h",
    });
    const balanceSubjects: string[] = [];
    const host = createAccountModuleHost({
      createSingleAddressCoinModule: () =>
        ({
          ...createStubbedEvmCoinModule(),
          getBalance: async (_ctx: unknown, address: string) => {
            balanceSubjects.push(address);
            return [{ value: 7n, asset: { type: "native" as const } }];
          },
        }) as unknown as SingleAddressCoinModule,
      getContext: () => dummyContext(),
    });
    const source = createCoinModuleSource(host);
    const router = createAccountDataRouter([source]);

    await router.read("balance", tonDescriptor);

    expect(balanceSubjects).toEqual([tonAddress]);
    expect(source.supports(tonDescriptor, "receive")).toBe(false);
  });

  it("routes the UTXO/xpub reads, coin control and send, and keeps the account data in the stores it is given", async () => {
    const storesOf = createMemoryAccountStores();
    const derivationPaths: string[] = [];
    const host = createAccountModuleHost({
      utxoCoinModules: { bitcoin: createFakeUtxoCoinModule(derivationPaths) },
      storesOf,
      getContext: () => dummyContext(),
      signerOf: () => fakeSigner("0xbtcsig"),
    });
    const source = createCoinModuleSource(host);
    const router = createAccountDataRouter([source]);

    const balanceAnswer = await router.read("balance", btcDescriptor);
    expect(balanceAnswer.sourceId).toBe("coin-module");
    expect(balanceAnswer.data).toEqual([
      {
        assetId: "bitcoin",
        balance: "150000",
        spendableBalance: "150000",
      },
    ]);
    expect(new Set(derivationPaths)).toEqual(new Set(["84'/0'/0'"]));

    const btcUUID = computeAccountUUID(btcDescriptor);
    const utxos = await source.getHoldings(btcUUID, btcDescriptor);
    expect(utxos).toHaveLength(1);

    const store = storeWith(source);
    const prepared = await store.dispatch(
      prepareSend(
        btcDescriptor,
        SendRequestSchema.parse({
          assetId: "bitcoin",
          recipient: "bc1qrecipient",
          amount: "50000",
          familyOptions: { strategy: "least-waste" },
        }),
      ),
    );
    const signed = signedOf(
      await lastValueFrom(store.dispatch(signSend(prepared))(device).pipe(toArray())),
    );
    const broadcasted = await store.dispatch(broadcastSend(prepared, signed));
    expect(broadcasted.hash).toBe("btctx-optimistic");

    const receiveAnswer = await router.read("receive", btcDescriptor);
    expect(receiveAnswer.data).toEqual({
      address: "bc1qtest-0-1",
      verification: {
        type: "address",
        path: "m/84h/0h/0h/0/1",
        address: "bc1qtest-0-1",
      },
    });

    const restartedHost = createAccountModuleHost({
      utxoCoinModules: { bitcoin: createFakeUtxoCoinModule() },
      storesOf,
      getContext: () => dummyContext(),
    });
    const restartedRouter = createAccountDataRouter([createCoinModuleSource(restartedHost)]);
    const opsAfterRestart = await restartedRouter.read("operations", btcDescriptor);
    expect(opsAfterRestart.data.operations.map(op => [op.hash, op.confirmed])).toEqual([
      ["btctx-optimistic", false],
      ["btctx1", true],
    ]);
  });

  it("derives the addresses of a taproot account as taproot ones", async () => {
    const derivationPaths: string[] = [];
    const taprootDescriptor = AccountDescriptorSchema.parse({
      ...btcDescriptor,
      path: "m/86h/0h/0h",
    });
    const host = createAccountModuleHost({
      utxoCoinModules: { bitcoin: createFakeUtxoCoinModule(derivationPaths) },
      getContext: () => dummyContext(),
    });
    await createAccountDataRouter([createCoinModuleSource(host)]).read(
      "balance",
      taprootDescriptor,
    );
    expect(new Set(derivationPaths)).toEqual(new Set(["86'/0'/0'"]));
  });

  it("frees the inputs of a signed UTXO send the user cancels", async () => {
    const storesOf = createMemoryAccountStores();
    const host = createAccountModuleHost({
      utxoCoinModules: { bitcoin: createFakeUtxoCoinModule() },
      storesOf,
      getContext: () => dummyContext(),
      signerOf: () => fakeSigner("0xbtcsig"),
    });
    const source = createCoinModuleSource(host);
    const store = storeWith(source);
    const btcUUID = computeAccountUUID(btcDescriptor);
    const reserved = async () =>
      (await storesOf(btcUUID).history.list()).items.some(op => op.id.startsWith("reserved:"));
    await createAccountDataRouter([source]).read("balance", btcDescriptor);

    const prepared = await store.dispatch(
      prepareSend(
        btcDescriptor,
        SendRequestSchema.parse({
          assetId: "bitcoin",
          recipient: "bc1qrecipient",
          amount: "50000",
        }),
      ),
    );
    await lastValueFrom(store.dispatch(signSend(prepared))(device));
    expect(await reserved()).toBe(true);

    store.dispatch(releaseSend(prepared));
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(await reserved()).toBe(false);
  });

  it("routes local-only shielded Zcash account with in-memory UFVK secrets and dual-pool receive", async () => {
    const zcashUUID = computeAccountUUID(zcashDescriptor);
    const storesOf = createMemoryAccountStores();
    const seenSecrets: unknown[] = [];
    const host = zcashHost(storesOf, seenSecrets, uuid =>
      uuid === zcashUUID ? { viewingKey: "uview1secret" } : undefined,
    );
    const router = createAccountDataRouter([createCoinModuleSource(host)]);

    const [balance, receive] = await Promise.all([
      router.read("balance", zcashDescriptor),
      router.read("receive", zcashDescriptor),
    ]);

    expect(balance.data).toEqual([
      { assetId: "zcash", balance: "750000000", spendableBalance: "750000000" },
    ]);
    expect(seenSecrets).toEqual([{ viewingKey: "uview1secret" }]);
    const written = await writtenIn(storesOf, zcashUUID);
    expect(written).toContain("zcash-note-1");
    expect(written).not.toContain("uview1secret");
    expect(receive.data).toEqual({
      address: "t1transparent0",
      verification: {
        type: "address",
        path: "m/44h/133h/0h/0/0",
        address: "t1transparent0",
      },
      shielded: {
        address: "u1shieldedaddress",
        verification: {
          type: "shieldedAddress",
          path: "m/32h/133h/0h",
          address: "u1shieldedaddress",
        },
      },
    });
  });

  it("serves a local-only network through its custom module only, never as a UTXO module", async () => {
    const host = createAccountModuleHost({
      utxoCoinModules: { zcash: createFakeUtxoCoinModule() },
      getContext: () => dummyContext(),
    });

    expect(host.isCurrencySupported("zcash")).toBe(false);
    await expect(host.getAccountModule("zcash")).resolves.toBeUndefined();
  });

  it("reads the staking of a custom module only when its entry says it serves it", async () => {
    const hostWith = (servesStaking?: boolean) =>
      createAccountModuleHost({
        customAccountModules: {
          zcash: { module: createZcashModule([]), ...(servesStaking ? { servesStaking } : {}) },
        },
        getContext: () => dummyContext(),
      });

    expect((await hostWith(true).getAccountModule("zcash"))?.servesStaking).toBe(true);
    expect((await hostWith().getAccountModule("zcash"))?.servesStaking).toBeUndefined();
  });

  it("serves no local-only account without its secrets, nor through the generic path", async () => {
    const seenSecrets: unknown[] = [];
    const host = zcashHost(createMemoryAccountStores(), seenSecrets, () => undefined);
    const router = createAccountDataRouter([createCoinModuleSource(host)]);

    await expect(router.read("balance", zcashDescriptor)).rejects.toMatchObject({
      name: "AccountDataNotServedError",
    });
    expect(seenSecrets).toEqual([]);

    const generic = createAccountModuleHost();
    expect(generic.isCurrencySupported("zcash")).toBe(false);
  });
});
