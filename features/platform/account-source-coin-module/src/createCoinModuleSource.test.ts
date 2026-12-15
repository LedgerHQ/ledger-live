import { AccountDataNotServedError } from "@domain/api-account-data";
import {
  SignatureMismatchError,
  TransactionNotSignableError,
  type SigningDevice,
  type TransactionSignEvent,
} from "@domain/api-account-transaction";
import { AccountUUIDSchema } from "@domain/entity-account";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import type { AccountDataKind } from "@domain/entity-account-data";
import { AccountDescriptorSchema, type AccountDescriptor } from "@domain/entity-account-descriptor";
import { AccountReceiveSchema } from "@domain/entity-account-receive";
import { SendRequestSchema, type PreparedTransaction } from "@domain/entity-account-transaction";
import type { AccountModuleApi, AccountOperation } from "@ledgerhq/account-module-framework";
import type { Stake } from "@ledgerhq/coin-module-framework/api/types";
import { lastValueFrom, toArray } from "rxjs";
import type { AccountModuleBinding, AccountModuleHost } from "./accountModuleHost";
import { createCoinModuleSource } from "./createCoinModuleSource";

const BTC_XPUB =
  "xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz";
const ETH_ADDRESS = "0x1111111111111111111111111111111111111111";
const RECIPIENT = "0x2222222222222222222222222222222222222222";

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

const ACCOUNT_UUID = AccountUUIDSchema.parse("00000000-0000-5000-8000-000000000001");

const targetOf = (descriptor: AccountDescriptor, cursor?: string, signal?: AbortSignal) => ({
  accountUUID: ACCOUNT_UUID,
  descriptor,
  cursor,
  signal,
});

const at = (iso: string) => new Date(iso);

function operation(overrides: Partial<AccountOperation> & { id: string }): AccountOperation {
  return {
    hash: `0x${overrides.id}`,
    type: "OUT",
    value: 1_000n,
    fee: 0n,
    asset: { type: "native" },
    senders: [ETH_ADDRESS],
    recipients: [RECIPIENT],
    block: { height: 20_000_000, hash: "0xblock", time: at("2026-12-08T10:00:00.000Z") },
    date: at("2026-12-08T10:00:00.000Z"),
    failed: false,
    ...overrides,
  };
}

function createFakeModule(overrides: Partial<AccountModuleApi> = {}): AccountModuleApi {
  const module: AccountModuleApi = {
    getBalances: jest.fn(async () => ({ value: [] })),
    listOperations: jest.fn(async () => ({ value: { items: [] } })),
    getPendingOperations: jest.fn(async () => ({ value: [] })),
    getStakes: jest.fn(async () => ({ value: [] })),
    getAddresses: jest.fn(async () => ({ value: [] })),
    getFreshAddress: jest.fn(async () => ({
      value: { address: ETH_ADDRESS, derivationPath: "44'/60'/0'/0/0", index: 0 },
    })),
    getFreshAddresses: jest.fn(async () => ({ value: [] })),
    readBatch: jest.fn(async (context, account, request, options) => ({
      value: {
        ...(request.balances
          ? { balances: (await module.getBalances(context, account, options)).value }
          : {}),
        ...(request.operations
          ? {
              operations: (
                await module.listOperations(context, account, { ...request.operations, ...options })
              ).value,
            }
          : {}),
        ...(request.pendingOperations
          ? {
              pendingOperations: (await module.getPendingOperations(context, account, options))
                .value,
            }
          : {}),
      },
    })),
    estimateFees: jest.fn(async () => ({ value: 21_000n })),
    validateIntent: jest.fn(async () => ({
      errors: {},
      warnings: {},
      estimatedFees: 21_000n,
      amount: 100n,
      totalSpent: 21_100n,
    })),
    estimateMaxSpendable: jest.fn(async () => 0n),
    craftTransaction: jest.fn(async () => ({
      transaction: "0xraw",
      operation: operation({ id: "", hash: "", block: null, optimistic: true }),
    })),
    combine: jest.fn(async () => "0xsigned"),
    broadcast: jest.fn(async (_ctx, _acc, _tx, crafted) => ({
      ...crafted.operation,
      hash: "0xhash",
    })),
    ...overrides,
  };
  return module;
}

function createBinding(
  module: AccountModuleApi,
  overrides: Partial<AccountModuleBinding> = {},
): AccountModuleBinding {
  return {
    module,
    context: {
      config: async () => ({
        status: { type: "active" },
        name: "Ethereum",
        unit: { code: "ETH", name: "ETH", magnitude: 18 },
      }),
      logger: () => undefined,
    },
    accountDataOf: async (_uuid, descriptor) => ({
      descriptor: {
        currencyId: "ethereum",
        derivationMode: "",
        index: 0,
        key: descriptor.key,
        derivationPath: "44'/60'/0'/0/0",
      },
      state: { get: async () => undefined, put: async () => undefined },
      history: {
        upsert: async () => undefined,
        remove: async () => undefined,
        list: async () => ({ items: [] }),
      },
    }),
    resolveTokenId: async asset => {
      if (!("assetReference" in asset)) return undefined;
      if (asset.assetReference === "0xusdc") return "ethereum/erc20/usd__coin";
      if (asset.assetReference === "0xscam") return "ethereum/erc20/scam";
      return undefined;
    },
    servesStaking: true,
    ...overrides,
  };
}

function createHost(
  module: AccountModuleApi,
  overrides: Partial<AccountModuleHost> = {},
  bindingOverrides: Partial<AccountModuleBinding> = {},
): AccountModuleHost {
  const binding = createBinding(module, bindingOverrides);
  return {
    isCurrencySupported: currencyId => currencyId === "ethereum" || currencyId === "bitcoin",
    supportsUtxo: currencyId => currencyId === "bitcoin",
    servesOperations: () => true,
    servesReceive: () => true,
    getAccountModule: async () => binding,
    ...overrides,
  };
}

const stake = (overrides: Partial<Stake>): Stake => ({
  uid: "stake-1",
  address: ETH_ADDRESS,
  delegate: "0xvalidator",
  state: "active",
  asset: { type: "native" },
  amount: 32_000_000_000_000_000_000n,
  actions: ["undelegate", "claim_reward"],
  ...overrides,
});

const deferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>(r => {
    resolve = r;
  });
  return { promise, resolve };
};

const signer = () => jest.fn(async () => ({ signatures: ["0xdevicesig"], pubkey: "0xpubkey" }));
const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const signedEventOf = (events: TransactionSignEvent[]) => {
  const last = events.at(-1);
  if (last?.type !== "signed") throw new Error("Not signed");
  return last.signed;
};

describe("createCoinModuleSource", () => {
  describe("supports", () => {
    it("serves the account kinds of a supported currency", () => {
      const source = createCoinModuleSource(createHost(createFakeModule()));
      expect(source.id).toBe("coin-module");
      for (const kind of [
        "balance",
        "operations",
        "receive",
        "staking",
        "accountExistence",
        "accountGate",
      ]) {
        expect(source.supports(ethDescriptor, kind as AccountDataKind)).toBe(true);
      }
      expect(source.supports(ethDescriptor, "balanceHistory" as AccountDataKind)).toBe(false);
    });

    it("serves a utxo descriptor only for a currency the host reads from its xpub", () => {
      const source = createCoinModuleSource(
        createHost(createFakeModule(), { supportsUtxo: () => false }),
      );
      expect(source.supports(btcDescriptor, "balance")).toBe(false);
    });

    it("leaves operations and receive to the next source when the host does not serve them", () => {
      const source = createCoinModuleSource(
        createHost(createFakeModule(), {
          servesOperations: undefined,
          servesReceive: () => false,
        }),
      );
      expect(source.supports(ethDescriptor, "operations")).toBe(false);
      expect(source.supports(ethDescriptor, "receive")).toBe(false);
      expect(source.supports(ethDescriptor, "balance")).toBe(true);
    });
  });

  describe("refreshing reads", () => {
    it("runs the refreshing reads of one account one after the other", async () => {
      const events: string[] = [];
      const module = createFakeModule({
        getBalances: jest.fn(async () => {
          events.push("balance:start");
          await new Promise(resolve => setTimeout(resolve, 15));
          events.push("balance:end");
          return { value: [{ value: 1000n, asset: { type: "native" as const } }] };
        }),
        listOperations: jest.fn(async () => {
          events.push("operations");
          return { value: { items: [] } };
        }),
      });
      const source = createCoinModuleSource(createHost(module));
      const target = targetOf(ethDescriptor);
      await Promise.all([
        source.read!.balance!(target, undefined),
        source.read!.operations!(target, undefined),
      ]);
      expect(events).toEqual(["balance:start", "balance:end", "operations"]);
    });

    it("passes a signal to the refresh and aborts it once the timeout has passed", async () => {
      const module = createFakeModule({
        getBalances: jest.fn(
          (_ctx, _account, options) =>
            new Promise((_resolve, reject) => {
              options?.signal?.addEventListener("abort", () => reject(options.signal?.reason));
            }),
        ),
      });
      const source = createCoinModuleSource(createHost(module), { refreshTimeoutMs: 10 });
      await expect(source.read!.balance!(targetOf(ethDescriptor), undefined)).rejects.toMatchObject(
        { name: "AccountRefreshTimeoutError" },
      );
    });

    it("frees the account once a refresh fails, for the next read", async () => {
      const getBalances = jest
        .fn()
        .mockRejectedValueOnce(new Error("network down"))
        .mockResolvedValueOnce({ value: [{ value: 5n, asset: { type: "native" } }] });
      const source = createCoinModuleSource(createHost(createFakeModule({ getBalances })));
      await expect(source.read!.balance!(targetOf(ethDescriptor), undefined)).rejects.toThrow(
        "network down",
      );
      await expect(source.read!.balance!(targetOf(ethDescriptor), undefined)).resolves.toEqual([
        { assetId: "ethereum", balance: "5", spendableBalance: "5" },
      ]);
    });

    it("rejects with the caller's reason without calling the module once aborted", async () => {
      const module = createFakeModule();
      const controller = new AbortController();
      controller.abort(new Error("left the screen"));
      const source = createCoinModuleSource(createHost(module));
      await expect(
        source.read!.balance!(targetOf(ethDescriptor, undefined, controller.signal), undefined),
      ).rejects.toThrow("left the screen");
      expect(module.getBalances).not.toHaveBeenCalled();
    });
  });

  describe("balance", () => {
    it("answers the coin module's own error when the account module wraps it", async () => {
      const cause = new Error("Method Not Allowed");
      const wrapped = Object.assign(new Error(""), { name: "UnexpectedGetBalanceError", cause });
      const source = createCoinModuleSource(
        createHost(createFakeModule({ getBalances: jest.fn(async () => Promise.reject(wrapped)) })),
      );
      await expect(source.read!.balance!(targetOf(ethDescriptor), undefined)).rejects.toBe(cause);
    });

    it("leaves the balance to the next source when the binding reads none", async () => {
      const module = createFakeModule();
      const source = createCoinModuleSource(createHost(module, {}, { servesBalance: false }));
      await expect(source.read!.balance!(targetOf(ethDescriptor), undefined)).rejects.toMatchObject(
        {
          name: "AccountDataNotServedError",
        },
      );
      expect(module.getBalances).not.toHaveBeenCalled();
    });

    it("lists the native coin first, then the listed tokens not blacklisted", async () => {
      const module = createFakeModule({
        getBalances: jest.fn(async () => ({
          value: [
            { value: 1000n, locked: 300n, asset: { type: "native" as const } },
            { value: 5_000_000n, asset: { type: "erc20", assetReference: "0xusdc" } },
            { value: 999n, asset: { type: "erc20", assetReference: "0xscam" } },
          ],
        })),
      });
      const source = createCoinModuleSource(
        createHost(module, { blacklistedTokenIds: () => ["ethereum/erc20/scam"] }),
      );
      expect(await source.read!.balance!(targetOf(ethDescriptor), undefined)).toEqual([
        { assetId: "ethereum", balance: "1000", spendableBalance: "700" },
        { assetId: "ethereum/erc20/usd__coin", balance: "5000000", spendableBalance: "5000000" },
      ]);
    });

    it.each([
      [false, "1000"],
      [true, "1600"],
    ])(
      "sums several native entries only when they partition the balance (partitioned: %s)",
      async (partitionsNativeBalance, expected) => {
        const module = createFakeModule({
          getBalances: jest.fn(async () => ({
            value: [
              { value: 1000n, asset: { type: "native" as const } },
              { value: 600n, asset: { type: "native" as const } },
            ],
          })),
        });
        const source = createCoinModuleSource(createHost(module, {}, { partitionsNativeBalance }));
        const [native] = await source.read!.balance!(targetOf(ethDescriptor), undefined);
        expect(native?.balance).toBe(expected);
      },
    );
  });

  describe("operations", () => {
    const confirmedNative = operation({ id: "tx-1-native", hash: "0xconfirmed", fee: 21_000n });
    const confirmedToken = operation({
      id: "tx-1-erc20",
      hash: "0xconfirmed",
      asset: { type: "erc20", assetReference: "0xusdc" },
    });
    const optimistic = operation({
      id: "0xoptimistic-OUT",
      hash: "0xoptimistic",
      block: null,
      date: at("2026-12-08T09:00:00.000Z"),
      optimistic: true,
    });
    const fromMempool = operation({
      id: "0xmempool-IN",
      hash: "0xmempool",
      type: "IN",
      block: null,
      date: at("2026-12-08T11:00:00.000Z"),
    });

    it("lists the mempool operations on the first page, each once, with the refreshed history", async () => {
      const module = createFakeModule({
        listOperations: jest.fn(async () => ({
          value: { items: [optimistic, confirmedNative, confirmedToken], next: "2" },
        })),
        getPendingOperations: jest.fn(async () => ({ value: [fromMempool, optimistic] })),
      });
      const source = createCoinModuleSource(createHost(module));
      const page = await source.read!.operations!(targetOf(ethDescriptor), { limit: 10 });

      expect(module.readBatch).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        { operations: { limit: 10 }, pendingOperations: true },
        expect.objectContaining({ refresh: true, signal: expect.any(AbortSignal) }),
      );
      expect(page.nextCursor).toBe("2");
      expect(page.operations.map(op => [op.hash, op.assetId, op.confirmed, op.parentId])).toEqual([
        ["0xmempool", "ethereum", false, undefined],
        ["0xoptimistic", "ethereum", false, undefined],
        ["0xconfirmed", "ethereum", true, undefined],
        ["0xconfirmed", "ethereum/erc20/usd__coin", true, "ethereum-tx-1-native"],
      ]);
    });

    it("reads a later page from the stored history, without the pending operations already listed", async () => {
      const module = createFakeModule({
        listOperations: jest.fn(async () => ({ value: { items: [optimistic, confirmedNative] } })),
      });
      const source = createCoinModuleSource(createHost(module));
      const page = await source.read!.operations!(targetOf(ethDescriptor, "2"), {
        limit: 10,
      });

      expect(module.readBatch).not.toHaveBeenCalled();
      expect(module.listOperations).toHaveBeenCalledWith(expect.anything(), expect.anything(), {
        cursor: "2",
        limit: 10,
      });
      expect(page.operations.map(op => op.hash)).toEqual(["0xconfirmed"]);
    });

    it("walks the next pages while the asset filter leaves the page empty", async () => {
      const pages: Record<string, { items: AccountOperation[]; next?: string }> = {
        first: { items: [confirmedNative], next: "1" },
        "1": { items: [operation({ id: "other" })], next: "2" },
        "2": { items: [confirmedToken] },
      };
      const module = createFakeModule({
        listOperations: jest.fn(async (_ctx, _account, options) => ({
          value: pages[options?.cursor ?? "first"],
        })),
      });
      const source = createCoinModuleSource(createHost(module));
      const page = await source.read!.operations!(targetOf(ethDescriptor), {
        limit: 1,
        filterAsset: CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin"),
      });

      expect(module.listOperations).toHaveBeenCalledTimes(3);
      expect(page.operations.map(op => [op.assetId, op.parentId])).toEqual([
        ["ethereum/erc20/usd__coin", "ethereum-tx-1-native"],
      ]);
      expect(page.nextCursor).toBeUndefined();
    });
  });

  describe("receive", () => {
    it("reads the fresh address with its device path and the memo the host adds", async () => {
      const module = createFakeModule();
      const source = createCoinModuleSource(
        createHost(module, {
          withReceiveMemo: (_currencyId, receive) => ({ ...receive, memo: { type: "text" } }),
        }),
      );
      expect(await source.read!.receive!(targetOf(ethDescriptor), undefined)).toEqual({
        address: ETH_ADDRESS,
        verification: { type: "address", path: "m/44h/60h/0h/0/0", address: ETH_ADDRESS },
        memo: { type: "text" },
      });
    });

    it("answers the receive the host reads from the descriptor, without the account module", async () => {
      const module = createFakeModule();
      const fromDescriptor = AccountReceiveSchema.parse({
        address: ETH_ADDRESS,
        verification: { type: "address", path: "m/44h/60h/0h/0/0", address: ETH_ADDRESS },
      });
      const source = createCoinModuleSource(
        createHost(module, { receiveFromDescriptor: () => fromDescriptor }),
      );
      expect(await source.read!.receive!(targetOf(ethDescriptor), undefined)).toBe(fromDescriptor);
      expect(module.getFreshAddress).not.toHaveBeenCalled();
    });
  });

  describe("staking", () => {
    it("maps the positions as the coin-module source does", async () => {
      const module = createFakeModule({
        getStakes: jest.fn(async () => ({
          value: [
            stake({
              amountRewarded: 500_000n,
              details: { validatorName: "Ledger", canStake: false },
            }),
            stake({ uid: "finalizable-2", state: "inactive", actions: ["withdraw"] }),
          ],
        })),
      });
      const source = createCoinModuleSource(createHost(module));
      const staking = await source.read!.staking!(targetOf(ethDescriptor), undefined);
      expect(staking.positions.map(p => [p.id, p.state, p.actions, p.validatorName])).toEqual([
        ["stake-1", "active", ["claim_reward"], "Ledger"],
        ["finalizable-2", "withdrawable", ["withdraw"], undefined],
      ]);
    });

    it("leaves staking to the next source when the binding does not serve it", async () => {
      const source = createCoinModuleSource(
        createHost(createFakeModule(), {}, { servesStaking: false }),
      );
      await expect(source.read!.staking!(targetOf(ethDescriptor), undefined)).rejects.toMatchObject(
        { name: "AccountDataNotServedError" },
      );
    });
  });

  describe("account existence and gate", () => {
    it("gates an account that is not activated behind onboarding", async () => {
      const source = createCoinModuleSource(
        createHost(
          createFakeModule(),
          {},
          {
            getAccountStatus: async () => ({ used: true, activated: false }),
          },
        ),
      );
      expect(await source.read!.accountExistence!(targetOf(ethDescriptor), undefined)).toEqual({
        used: true,
      });
      expect(await source.read!.accountGate!(targetOf(ethDescriptor), undefined)).toEqual({
        gate: { type: "onboarding" },
      });
    });
  });

  describe("account lock", () => {
    it("runs the refreshing reads of one account one at a time", async () => {
      const balanceGate = deferred();
      const balanceStarted = deferred();
      const events: string[] = [];
      const module = createFakeModule({
        getBalances: jest.fn(async () => {
          events.push("balance:start");
          balanceStarted.resolve();
          await balanceGate.promise;
          events.push("balance:end");
          return { value: [] };
        }),
        listOperations: jest.fn(async () => {
          events.push("operations");
          return { value: { items: [] } };
        }),
      });
      const source = createCoinModuleSource(createHost(module));

      const balance = source.read!.balance!(targetOf(ethDescriptor), undefined);
      await balanceStarted.promise;
      const operations = source.read!.operations!(targetOf(ethDescriptor), { limit: 10 });
      await new Promise(resolve => setTimeout(resolve, 5));
      expect(events).toEqual(["balance:start"]);
      balanceGate.resolve();
      await Promise.all([balance, operations]);

      expect(events).toEqual(["balance:start", "balance:end", "operations"]);
    });
  });

  describe("send", () => {
    const request = SendRequestSchema.parse({
      assetId: "ethereum",
      recipient: RECIPIENT,
      amount: "100",
    });
    const device = { sessionId: "session", compatDeviceId: "device" } as unknown as SigningDevice;
    it("refreshes the account, validates, then crafts into a payload that survives JSON", async () => {
      const calls: string[] = [];
      const module = createFakeModule();
      (module.readBatch as jest.Mock).mockImplementation(async (_c, _a, req, options) => {
        calls.push(`refresh:${Object.keys(req).join(",")}:${options.refresh}`);
        return { value: {} };
      });
      (module.validateIntent as jest.Mock).mockImplementation(async () => {
        calls.push("validate");
        return { errors: {}, warnings: {}, estimatedFees: 21n, amount: 100n, totalSpent: 121n };
      });
      const signTransaction = signer();
      const source = createCoinModuleSource(createHost(module, {}, { signTransaction }));

      const prepared = await source.send.prepare(targetOf(ethDescriptor), request);
      calls.push("crafted");
      const kept: PreparedTransaction = JSON.parse(JSON.stringify(prepared));
      const events = await lastValueFrom(
        source.send.sign(targetOf(ethDescriptor), kept, device).pipe(toArray()),
      );

      expect(calls).toEqual(["refresh:balances,pendingOperations:true", "validate", "crafted"]);
      expect(prepared).toMatchObject({
        amount: "100",
        fees: "21",
        feeAssetId: "ethereum",
        totalSpent: "121",
        errors: [],
      });
      expect(module.craftTransaction).toHaveBeenCalledTimes(1);
      expect(signTransaction).toHaveBeenCalledWith(
        device,
        expect.anything(),
        expect.objectContaining({ transaction: "0xraw" }),
      );
      expect(module.combine).toHaveBeenCalledWith(
        expect.anything(),
        expect.anything(),
        expect.objectContaining({ transaction: "0xraw" }),
        ["0xdevicesig"],
        { pubkey: "0xpubkey" },
      );
      expect(events.map(event => event.type)).toEqual([
        "device-signature-requested",
        "device-signature-granted",
        "signed",
      ]);
      expect(signedEventOf(events)).toEqual({
        payload: { unsigned: "0xraw", signed: "0xsigned" },
      });
    });

    it("estimates the fees of each strategy", async () => {
      const module = createFakeModule({
        estimateFees: jest.fn(async (_c, _a, intent) => ({
          value: intent.feesStrategy === "fast" ? 42n : 21n,
        })),
      });
      const source = createCoinModuleSource(createHost(module, {}, { signTransaction: signer() }));

      const fees = await source.send.estimateFees!(targetOf(ethDescriptor), request, [
        "medium",
        "fast",
      ]);

      expect(fees).toEqual([
        { strategy: "medium", fees: "21", feeAssetId: "ethereum" },
        { strategy: "fast", fees: "42", feeAssetId: "ethereum" },
      ]);
    });

    it("crafts nothing for an invalid send, reports its issues, and refuses to sign it", async () => {
      const insufficient = Object.assign(new Error("Not enough"), {
        name: "NotEnoughBalance",
        missing: "21",
      });
      const module = createFakeModule({
        validateIntent: jest.fn(async () => ({
          errors: { amount: insufficient },
          warnings: {},
          estimatedFees: 21n,
          amount: 100n,
          totalSpent: 121n,
        })),
      });
      const source = createCoinModuleSource(createHost(module, {}, { signTransaction: signer() }));

      const prepared = await source.send.prepare(targetOf(ethDescriptor), request);

      expect(prepared.errors).toEqual([
        {
          name: "NotEnoughBalance",
          message: "Not enough",
          field: "amount",
          params: { missing: "21" },
        },
      ]);
      expect(prepared.payload).toBeNull();
      expect(module.craftTransaction).not.toHaveBeenCalled();
      await expect(
        lastValueFrom(source.send.sign(targetOf(ethDescriptor), prepared, device)),
      ).rejects.toBeInstanceOf(TransactionNotSignableError);
    });

    it("hands a token, fees in another asset or an account without a signer to the next source", async () => {
      const signing = createCoinModuleSource(
        createHost(createFakeModule(), {}, { signTransaction: signer() }),
      );
      const unsigned = createCoinModuleSource(createHost(createFakeModule()));
      const token = SendRequestSchema.parse({ ...request, assetId: "ethereum/erc20/usd__coin" });
      const sponsored = SendRequestSchema.parse({
        ...request,
        feeAssetId: "ethereum/erc20/usd__coin",
      });

      await expect(signing.send.prepare(targetOf(ethDescriptor), token)).rejects.toBeInstanceOf(
        AccountDataNotServedError,
      );
      await expect(signing.send.prepare(targetOf(ethDescriptor), sponsored)).rejects.toBeInstanceOf(
        AccountDataNotServedError,
      );
      await expect(unsigned.send.prepare(targetOf(ethDescriptor), request)).rejects.toBeInstanceOf(
        AccountDataNotServedError,
      );
    });

    it("broadcasts only the signature of its own preparation, and returns its pending rows", async () => {
      const source = createCoinModuleSource(
        createHost(createFakeModule(), {}, { signTransaction: signer() }),
      );
      const target = targetOf(ethDescriptor);
      const prepared = await source.send.prepare(target, request);

      await expect(
        source.send.broadcast(target, prepared, {
          payload: { unsigned: "0xother", signed: "0xsigned" },
        }),
      ).rejects.toBeInstanceOf(SignatureMismatchError);

      const signed = signedEventOf(
        await lastValueFrom(source.send.sign(target, prepared, device).pipe(toArray())),
      );
      const broadcasted = await source.send.broadcast(target, prepared, signed);

      expect(broadcasted.hash).toBe("0xhash");
      expect(broadcasted.operations.map(op => [op.hash, op.confirmed, op.assetId])).toEqual([
        ["0xhash", false, "ethereum"],
      ]);
    });

    it("releases the reservation of a preparation never broadcast", async () => {
      const releaseReservation = jest.fn(async () => undefined);
      const source = createCoinModuleSource(
        createHost(createFakeModule(), {}, { signTransaction: signer(), releaseReservation }),
      );
      const prepared = await source.send.prepare(targetOf(ethDescriptor), request);

      source.send.release!(targetOf(ethDescriptor), prepared);
      await flush();

      expect(releaseReservation).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ transaction: "0xraw" }),
      );
    });

    it("keeps the reservation once a broadcast was attempted, even a failed one", async () => {
      const releaseReservation = jest.fn(async () => undefined);
      const module = createFakeModule({
        broadcast: jest.fn(async () => {
          throw new Error("timeout");
        }),
      });
      const source = createCoinModuleSource(
        createHost(module, {}, { signTransaction: signer(), releaseReservation }),
      );
      const target = targetOf(ethDescriptor);
      const prepared = await source.send.prepare(target, request);
      const signed = signedEventOf(
        await lastValueFrom(source.send.sign(target, prepared, device).pipe(toArray())),
      );

      await expect(source.send.broadcast(target, prepared, signed)).rejects.toThrow("timeout");
      source.send.release!(target, prepared);
      await flush();

      expect(releaseReservation).not.toHaveBeenCalled();
    });
  });
});
