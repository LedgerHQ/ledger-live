import { createBaseAccountModule, type BaseAccountCoinModule } from "@ledgerhq/account-module-base";
import {
  createMemoryHistoryStore,
  createMemoryStateStore,
  type AccountCoinModule,
  type AccountDescriptor,
  type JsonValue,
} from "@ledgerhq/account-module-framework";
import { testContext } from "@ledgerhq/account-module-framework/test-utils";
import {
  createHoldingsAccountModule,
  type HoldingsCoinModuleApi,
} from "@ledgerhq/account-module-holdings";
import type { Operation } from "@ledgerhq/coin-module-framework/api/types";

const time = new Date("2026-01-01T00:00:00.000Z");
const native = { type: "native" } as const;
const context = testContext();

const accountOf = <State extends JsonValue>(descriptor: AccountDescriptor) => ({
  descriptor,
  state: createMemoryStateStore<State>(),
  history: createMemoryHistoryStore(),
});

const notCalled = () => {
  throw new Error("not called by a balance read");
};

const writePath = {
  estimateFees: notCalled,
  validateIntent: notCalled,
  craftTransaction: notCalled,
  craftTransactionData: notCalled,
  combine: notCalled,
  broadcast: notCalled,
} satisfies Partial<AccountCoinModule>;

const lastBlock = async () => ({ height: 100, hash: "h100", time });

describe("account modules published by coin-modules", () => {
  it("should read the balance when the account is a single address", async () => {
    const coinModule: BaseAccountCoinModule = {
      ...writePath,
      lastBlock,
      listOperations: async () => ({ items: [] }),
      getBalance: async () => [{ value: 50n, asset: native }],
      getStakes: async () => ({ items: [] }),
      getNextSequence: async () => 0n,
    };
    const account = accountOf<never>({
      network: "stellar",
      index: 0,
      key: "address",
      derivationPath: "44'/148'/0'",
    });

    const { value } = await createBaseAccountModule(coinModule).getBalances(context, account, {
      refresh: true,
    });

    expect(value).toEqual([{ value: 50n, asset: native }]);
  });

  it("should read the confirmed balance when the account is an extended public key", async () => {
    const funding: Operation = {
      id: "funding",
      type: "NONE",
      senders: [],
      recipients: [],
      value: 0n,
      asset: native,
      tx: {
        hash: "funding",
        fees: 0n,
        date: time,
        block: { height: 10, hash: "h10", time },
        failed: false,
        holdings: {
          inputs: [{ holdingId: "external:0", address: "stranger", value: 1000n }],
          outputs: [{ holdingId: "funding:0", address: "address-0-0", value: 1000n }],
        },
      },
    };
    const coinModule: HoldingsCoinModuleApi = {
      ...writePath,
      lastBlock,
      getBlockInfo: async (_context, height) => ({ height, hash: `h${height}`, time }),
      deriveAddress: async (_context, { chain, index }) => `address-${chain}-${index}`,
      listOperations: async (_context, address) => ({
        items: address === "address-0-0" ? [funding] : [],
      }),
      listPendingOperations: async () => [],
      getOperation: notCalled,
    };
    const account = accountOf<never>({
      network: "bitcoin",
      index: 0,
      key: "xpub",
      derivationPath: "84'/0'/0'",
    });

    const { value } = await createHoldingsAccountModule(coinModule).getBalances(context, account, {
      refresh: true,
    });

    expect(value).toEqual([expect.objectContaining({ value: 1000n, confirmed: 1000n })]);
  });
});
