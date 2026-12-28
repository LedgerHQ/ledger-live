import BigNumber from "bignumber.js";
import bs58 from "bs58";
import { decodeMessage } from "@ledgerhq/coin-solana/network/chain/transaction";
import { solanaDefaults } from "@ledgerhq/coin-solana/config";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { asDerivationMode } from "@ledgerhq/ledger-wallet-framework/derivation";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account, Operation } from "@ledgerhq/types-live";
import { getAccountBridge } from "../../bridge/impl";
import { currencyDefaultsToLiveConfig } from "../../config";
import { liveConfig } from "../../config/sharedConfig";
import { estimateSolanaStakeDepositMax } from "./stakeDepositEstimate";
import { createStakeAccountTransaction } from "./transactions";

type Phase = "estimate" | "prepare" | "validate";
type MessageKind = "create" | "undelegate" | "withdraw";

const STAKE_INSTRUCTION_WITHDRAW = 4;
const STAKE_INSTRUCTION_DEACTIVATE = 5;
const SET_COMPUTE_UNIT_PRICE = 3;
const COMPUTE_UNITS_PER_MESSAGE = 200_000;
const SOL = 1_000_000_000;
const STAKE_PROGRAM = "Stake11111111111111111111111111111111111111";
const COMPUTE_BUDGET_PROGRAM = "ComputeBudget111111111111111111111111111111";

type Message = ReturnType<typeof decodeMessage>;
type Instruction = { programAddress: string; data: Uint8Array };

function messageOf(bytes: Uint8Array): Message {
  return decodeMessage({ messageBytes: bytes, signatures: {} } as unknown as Parameters<
    typeof decodeMessage
  >[0]);
}

function instructionsOf(message: Message): Instruction[] {
  if (message.version === 1) throw new Error("the crafting builds legacy messages only");
  return message.instructions.map(({ programAddressIndex, data }) => ({
    programAddress: message.staticAccounts[programAddressIndex],
    data: Uint8Array.from(data ?? []),
  }));
}

type ChainState = {
  baseFee: number;
  recentPriorityFee: number;
  rent: number;
  minimumDelegation: number;
  phase: Phase;
  feeBump: Partial<Record<Phase, number>>;
  failing: { createFee: Phase[]; unstakeFees: Phase[]; rent: Phase[]; minimumDelegation: Phase[] };
  unpriced: Partial<Record<MessageKind, Partial<Record<Phase, number>>>>;
  reshapeMaxSpendable: (maxSpendable: BigNumber) => BigNumber;
  reshapePrepared: (prepared: PreparedShape) => PreparedShape;
};

type PreparedShape = Record<string, unknown> & { feeParameters?: Record<string, unknown> };

const withReserve = (prepared: PreparedShape, reserve: unknown): PreparedShape => ({
  ...prepared,
  feeParameters: { ...prepared.feeParameters, reserve },
});

const initialChain = (): ChainState => ({
  baseFee: 5_000,
  recentPriorityFee: 0,
  rent: 2_282_880,
  minimumDelegation: SOL,
  phase: "estimate",
  feeBump: {},
  failing: { createFee: [], unstakeFees: [], rent: [], minimumDelegation: [] },
  unpriced: {},
  reshapeMaxSpendable: maxSpendable => maxSpendable,
  reshapePrepared: prepared => prepared,
});

const chain = initialChain();

function resetChain() {
  Object.assign(chain, initialChain());
}

function kindOf(message: Message): MessageKind {
  const stake = instructionsOf(message).find(
    instruction => instruction.programAddress === STAKE_PROGRAM,
  );
  if (!stake) return "create";
  const type = Buffer.from(stake.data).readUInt32LE(0);
  if (type === STAKE_INSTRUCTION_DEACTIVATE) return "undelegate";
  return type === STAKE_INSTRUCTION_WITHDRAW ? "withdraw" : "create";
}

function priorityFeeOf(message: Message): number {
  const priced = instructionsOf(message).find(
    instruction =>
      instruction.programAddress === COMPUTE_BUDGET_PROGRAM &&
      instruction.data[0] === SET_COMPUTE_UNIT_PRICE,
  );
  if (!priced) return 0;
  const microLamports = Number(Buffer.from(priced.data).readBigUInt64LE(1));
  return Math.ceil((microLamports * COMPUTE_UNITS_PER_MESSAGE) / 1_000_000);
}

function failsNow(phases: Phase[]): boolean {
  return phases.includes(chain.phase);
}

function answersNoFee(kind: MessageKind): boolean {
  const remaining = chain.unpriced[kind]?.[chain.phase] ?? 0;
  if (remaining === 0) return false;
  chain.unpriced[kind] = { ...chain.unpriced[kind], [chain.phase]: remaining - 1 };
  return true;
}

let blockhashesIssued = 0;

const fakeChainApi = {
  config: {},
  getLatestBlockhash: async () => ({
    blockhash: bs58.encode(Buffer.alloc(32, ++blockhashesIssued % 256)),
    lastValidBlockHeight: 100,
  }),
  getRecentPrioritizationFees: async () => [
    { slot: 1, prioritizationFee: chain.recentPriorityFee },
  ],
  getSimulationComputeUnits: async () => null,
  getFeeForMessage: async (bytes: Uint8Array) => {
    const message = messageOf(bytes);
    const kind = kindOf(message);
    if (failsNow(kind === "create" ? chain.failing.createFee : chain.failing.unstakeFees)) {
      throw new Error("RPC unavailable");
    }
    if (answersNoFee(kind)) return null;
    return chain.baseFee + priorityFeeOf(message) + (chain.feeBump[chain.phase] ?? 0);
  },
  getMinimumBalanceForRentExemption: async () => {
    if (failsNow(chain.failing.rent)) throw new Error("RPC unavailable");
    return chain.rent;
  },
  getStakeMinimumDelegation: async () => {
    if (failsNow(chain.failing.minimumDelegation)) throw new Error("RPC unavailable");
    return chain.minimumDelegation;
  },
};

jest.mock("@ledgerhq/coin-solana/network/index", () => ({
  ...jest.requireActual("@ledgerhq/coin-solana/network/index"),
  getChainAPI: () => fakeChainApi,
}));

async function getAccountBridgeInPhases(...args: unknown[]) {
  chain.phase = "estimate";
  const bridge = await jest.requireActual("../../bridge/impl").getAccountBridge(...args);
  return {
    ...bridge,
    estimateMaxSpendable: async (...params: unknown[]) => {
      chain.phase = "estimate";
      return chain.reshapeMaxSpendable(await bridge.estimateMaxSpendable(...params));
    },
    prepareTransaction: async (...params: unknown[]) => {
      chain.phase = "prepare";
      return chain.reshapePrepared(await bridge.prepareTransaction(...params));
    },
    getTransactionStatus: (...params: unknown[]) => {
      chain.phase = "validate";
      return bridge.getTransactionStatus(...params);
    },
  };
}

jest.mock(
  "../../bridge/impl",
  () =>
    new Proxy(
      {},
      {
        get: (_target, name) =>
          name === "getAccountBridge"
            ? getAccountBridgeInPhases
            : jest.requireActual("../../bridge/impl")[name],
      },
    ),
);

beforeAll(() => {
  LiveConfig.setConfig({
    ...liveConfig,
    ...currencyDefaultsToLiveConfig({
      solana: { ...solanaDefaults.solana, fees: { blockhashRetryDelayMs: 0 } },
    }),
  });
});

beforeEach(resetChain);

const ADDRESS = "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM";

function solanaAccount(
  spendableLamports: number,
  pendingOperations: Operation[] = [],
  overrides: Partial<Account> = {},
): Account {
  const account = genAccount("stake-deposit-estimate", {
    currency: getCryptoCurrencyById("solana"),
    operationsSize: 0,
    subAccountsCount: 0,
  });
  return {
    ...account,
    id: `js:2:solana:${ADDRESS}:solanaMain`,
    freshAddress: ADDRESS,
    derivationMode: asDerivationMode("solanaMain"),
    balance: new BigNumber(spendableLamports),
    spendableBalance: new BigNumber(spendableLamports),
    pendingOperations,
    subAccounts: [],
    ...overrides,
  };
}

function pendingSend(valueLamports: number, feeLamports: number): Operation {
  return {
    id: "pending-send",
    hash: "pending-send-hash",
    type: "OUT",
    value: new BigNumber(valueLamports),
    fee: new BigNumber(feeLamports),
    senders: [ADDRESS],
    recipients: [],
    blockHeight: null,
    blockHash: null,
    accountId: `js:2:solana:${ADDRESS}:solanaMain`,
    date: new Date(0),
    extra: {},
  };
}

function pendingStakeOperation(id: string, valueLamports: number, feeLamports: number): Operation {
  return { ...pendingSend(valueLamports, feeLamports), id, hash: `${id}-hash`, type: "DELEGATE" };
}

function pendingStakeCreations(count: number): Operation[] {
  return Array.from({ length: count }, (_, index) =>
    pendingStakeOperation(`pending-stake-${index}`, SOL + chain.rent, FEE_OF_ONE_MESSAGE),
  );
}

function accountHolding(lamports: bigint): Account {
  const balance = new BigNumber(lamports.toString());
  return solanaAccount(0, [], { balance, spendableBalance: balance });
}

async function amountErrorOf(account: Account, lamports: BigNumber): Promise<string | undefined> {
  const bridge = await getAccountBridge(account);
  const draft = bridge.updateTransaction(
    bridge.createTransaction(account),
    createStakeAccountTransaction("", lamports),
  );
  const prepared = await bridge.prepareTransaction(account, draft);
  const status = await bridge.getTransactionStatus(account, prepared);
  return status.errors.amount?.name;
}

const FEE_OF_ONE_MESSAGE = 5_000 + 2_000;
const FEE_WITH_UNSTAKE_RESERVE = 3 * FEE_OF_ONE_MESSAGE;
const FEES_TO_UNSTAKE_A_STAKE_ACCOUNT = 2 * FEE_OF_ONE_MESSAGE;

describe("estimateSolanaStakeDepositMax", () => {
  describe("the largest amount the host accepts", () => {
    it("is the balance minus the creation fee, the unstake reserve and the stake account rent", async () => {
      const max = await estimateSolanaStakeDepositMax(solanaAccount(10 * SOL));

      expect(max.toFixed()).toBe(String(10 * SOL - FEE_WITH_UNSTAKE_RESERVE - chain.rent));
    });

    it.each([1.5, 2, 10, 123.456789])(
      "passes the host validation at the maximum and fails with NotEnoughBalance one lamport above it (%s SOL)",
      async sol => {
        const account = solanaAccount(Math.round(sol * SOL));

        const max = await estimateSolanaStakeDepositMax(account);

        expect(await amountErrorOf(account, max)).toBeUndefined();
        expect(await amountErrorOf(account, max.plus(1))).toBe("NotEnoughBalance");
      },
    );

    it("keeps the pending debits of a transaction still being broadcast out of the maximum", async () => {
      const account = solanaAccount(10 * SOL, [pendingSend(3 * SOL, 5_000)]);

      const max = await estimateSolanaStakeDepositMax(account);

      expect(max.toFixed()).toBe(
        String(10 * SOL - 3 * SOL - 5_000 - FEE_WITH_UNSTAKE_RESERVE - chain.rent),
      );
      expect(await amountErrorOf(account, max)).toBeUndefined();
      expect(await amountErrorOf(account, max.plus(1))).toBe("NotEnoughBalance");
    });

    it("answers zero, without failing, when the balance cannot cover the fee, the reserve and the rent", async () => {
      const covered = FEE_WITH_UNSTAKE_RESERVE + chain.rent;

      await expect(estimateSolanaStakeDepositMax(solanaAccount(covered - 1))).resolves.toEqual(
        new BigNumber(0),
      );
      await expect(estimateSolanaStakeDepositMax(solanaAccount(0))).resolves.toEqual(
        new BigNumber(0),
      );
    });

    it("answers the single lamport that the balance leaves above those costs", async () => {
      const account = solanaAccount(FEE_WITH_UNSTAKE_RESERVE + chain.rent + 1);

      const max = await estimateSolanaStakeDepositMax(account);

      expect(max.toFixed()).toBe("1");
    });

    it("still answers with the funds when they are below the minimum delegation, which is a separate rule", async () => {
      const account = solanaAccount(SOL / 2);

      const max = await estimateSolanaStakeDepositMax(account);

      expect(max.toFixed()).toBe(String(SOL / 2 - FEE_WITH_UNSTAKE_RESERVE - chain.rent));
      expect(await amountErrorOf(account, max)).toBe("SolanaStakeAccountAmountTooLow");
    });
  });

  describe("a stake account that a pending transaction is still creating", () => {
    it.each([1, 2, 3])(
      "leaves the fees to unstake it, and the new stake account, out of the maximum (%s pending)",
      async count => {
        const pending = pendingStakeCreations(count);
        const account = solanaAccount(20 * SOL, pending);
        const pendingSpent = pending.reduce(
          (sum, operation) => sum.plus(operation.value).plus(operation.fee),
          new BigNumber(0),
        );

        const max = await estimateSolanaStakeDepositMax(account);

        const left = account.spendableBalance
          .minus(pendingSpent)
          .minus(max)
          .minus(chain.rent)
          .minus(FEE_OF_ONE_MESSAGE);
        expect(left.toFixed()).toBe(String((count + 1) * FEES_TO_UNSTAKE_A_STAKE_ACCOUNT));
      },
    );

    it("still passes the host validation at the maximum", async () => {
      const account = solanaAccount(20 * SOL, pendingStakeCreations(1));

      const max = await estimateSolanaStakeDepositMax(account);

      expect(await amountErrorOf(account, max)).toBeUndefined();
    });

    it("does not count the pending delegation of a stake account that already exists", async () => {
      const account = solanaAccount(10 * SOL, [
        pendingStakeOperation("pending-delegation", 0, FEE_OF_ONE_MESSAGE),
      ]);

      const max = await estimateSolanaStakeDepositMax(account);

      expect(max.toFixed()).toBe(
        String(10 * SOL - FEE_OF_ONE_MESSAGE - FEE_WITH_UNSTAKE_RESERVE - chain.rent),
      );
    });
  });

  describe("fees that moved between the two reads of the estimate", () => {
    it("quotes the minimum delegation, not a few lamports below it, when the fees fell after the first read", async () => {
      const account = solanaAccount(SOL + chain.rent + FEE_WITH_UNSTAKE_RESERVE);
      chain.feeBump = { estimate: 1_000 };

      const max = await estimateSolanaStakeDepositMax(account);

      expect(max.toFixed()).toBe(String(chain.minimumDelegation));
      expect(await amountErrorOf(account, max)).toBeUndefined();
    });

    it("quotes what the fees of the preparation allow when they rose after the first read", async () => {
      const account = solanaAccount(10 * SOL);
      chain.feeBump = { prepare: 1_000 };

      const max = await estimateSolanaStakeDepositMax(account);

      expect(max.toFixed()).toBe(
        String(10 * SOL - FEE_WITH_UNSTAKE_RESERVE - 3 * 1_000 - chain.rent),
      );
      expect(await amountErrorOf(account, max)).toBeUndefined();
    });
  });

  describe("a balance beyond the deposits that the crafting adds exactly", () => {
    const LARGEST_EXACT_DEPOSIT = BigInt(Number.MAX_SAFE_INTEGER);

    it("quotes the largest deposit that the crafting adds exactly", async () => {
      const account = accountHolding(LARGEST_EXACT_DEPOSIT + BigInt(FEE_WITH_UNSTAKE_RESERVE));

      const max = await estimateSolanaStakeDepositMax(account);

      expect(max.plus(chain.rent).toFixed()).toBe(String(Number.MAX_SAFE_INTEGER));
    });

    it.each([
      ["one lamport beyond it", LARGEST_EXACT_DEPOSIT + BigInt(FEE_WITH_UNSTAKE_RESERVE) + 1n],
      ["a deposit that the crafting rounds up by a lamport", 9_007_199_257_044_871n],
    ])("rejects a quote whose deposit is %s", async (_name, lamports) => {
      await expect(estimateSolanaStakeDepositMax(accountHolding(lamports))).rejects.toMatchObject({
        name: "SolanaStakeDepositEstimateError",
        reason: "candidate_refused",
      });
    });
  });

  describe("no constant stands in for the network", () => {
    it("follows a doubled stake account rent", async () => {
      const account = solanaAccount(10 * SOL);
      const before = await estimateSolanaStakeDepositMax(account);

      chain.rent *= 2;
      const after = await estimateSolanaStakeDepositMax(account);

      expect(before.minus(after).toFixed()).toBe("2282880");
    });

    it("follows a doubled priority fee, which every one of the three messages pays", async () => {
      const account = solanaAccount(10 * SOL);
      const before = await estimateSolanaStakeDepositMax(account);

      chain.recentPriorityFee = 20_000;
      const after = await estimateSolanaStakeDepositMax(account);

      expect(before.minus(after).toFixed()).toBe(String(3 * 2_000));
    });

    it("follows a base fee that moved between two estimates", async () => {
      const account = solanaAccount(10 * SOL);
      const before = await estimateSolanaStakeDepositMax(account);

      chain.baseFee += 1_000;
      const after = await estimateSolanaStakeDepositMax(account);

      expect(before.minus(after).toFixed()).toBe(String(3 * 1_000));
    });

    it("lets a maximum from before a fee increase fail the host validation, and a new estimate recover", async () => {
      const account = solanaAccount(10 * SOL);
      const stale = await estimateSolanaStakeDepositMax(account);

      chain.baseFee += 1_000;

      expect(await amountErrorOf(account, stale)).toBe("NotEnoughBalance");
      const renewed = await estimateSolanaStakeDepositMax(account);
      expect(await amountErrorOf(account, renewed)).toBeUndefined();
    });
  });

  describe("a component that is unavailable fails the estimate", () => {
    it.each<[string, Partial<ChainState["failing"]>]>([
      ["the creation fee at estimation", { createFee: ["estimate"] }],
      ["the creation fee at preparation", { createFee: ["prepare"] }],
      ["the stake account rent at estimation", { rent: ["estimate"] }],
      ["the stake account rent at preparation", { rent: ["prepare"] }],
      [
        "any figure, at any step",
        {
          createFee: ["estimate", "prepare", "validate"],
          unstakeFees: ["estimate", "prepare", "validate"],
          rent: ["estimate", "prepare", "validate"],
          minimumDelegation: ["estimate", "prepare", "validate"],
        },
      ],
    ])("rejects when %s cannot be read", async (_name, failing) => {
      chain.failing = { ...chain.failing, ...failing };

      await expect(estimateSolanaStakeDepositMax(solanaAccount(10 * SOL))).rejects.toThrow(
        "RPC unavailable",
      );
    });

    it("never turns an estimation that failed into a zero or a spendable-balance quote", async () => {
      chain.failing.createFee = ["estimate", "prepare", "validate"];
      chain.failing.rent = ["estimate", "prepare", "validate"];

      const outcome = await estimateSolanaStakeDepositMax(solanaAccount(10 * SOL)).then(
        value => ({ value }),
        (error: unknown) => ({ error }),
      );

      expect(outcome).toHaveProperty("error");
      expect(outcome).not.toHaveProperty("value");
    });

    it("rejects when the unstake reserve of the prepared transaction could not be priced", async () => {
      chain.failing.unstakeFees = ["estimate", "prepare"];

      await expect(estimateSolanaStakeDepositMax(solanaAccount(10 * SOL))).rejects.toMatchObject({
        name: "SolanaStakeDepositEstimateError",
        reason: "unstake_reserve_unavailable",
      });
    });

    it("rejects when only the preparation could not price the unstake reserve", async () => {
      chain.failing.unstakeFees = ["prepare"];

      await expect(estimateSolanaStakeDepositMax(solanaAccount(10 * SOL))).rejects.toMatchObject({
        reason: "unstake_reserve_unavailable",
      });
    });

    it.each<[string, Partial<Account>]>([
      ["a spendable balance that is not a number", { spendableBalance: new BigNumber(NaN) }],
      ["pending operations that are missing", { pendingOperations: undefined }],
    ])("rejects an account with %s", async (_name, overrides) => {
      const account = solanaAccount(10 * SOL, [], overrides);

      await expect(estimateSolanaStakeDepositMax(account)).rejects.toMatchObject({
        reason: "balance_unavailable",
      });
    });

    it("rejects a stake account rent of zero, which no real network answers", async () => {
      chain.rent = 0;

      await expect(estimateSolanaStakeDepositMax(solanaAccount(10 * SOL))).rejects.toMatchObject({
        reason: "rent_unavailable",
      });
    });

    it("rejects a bridge send-max that is not an amount", async () => {
      chain.reshapeMaxSpendable = () => new BigNumber(NaN);

      await expect(estimateSolanaStakeDepositMax(solanaAccount(10 * SOL))).rejects.toMatchObject({
        reason: "balance_unavailable",
      });
    });
  });

  describe("a fee that the network did not give", () => {
    const EVERY_STEP: Phase[] = ["estimate", "prepare", "validate"];

    it.each<[string, MessageKind, Phase[]]>([
      ["the creation, at every step", "create", EVERY_STEP],
      ["the creation, at the preparation alone", "create", ["prepare"]],
      ["the undelegation of the reserve, at every step", "undelegate", EVERY_STEP],
      ["the undelegation of the reserve, at the preparation alone", "undelegate", ["prepare"]],
      ["the withdrawal of the reserve, at every step", "withdraw", EVERY_STEP],
      ["the withdrawal of the reserve, at the preparation alone", "withdraw", ["prepare"]],
    ])("rejects when the network gives no fee for %s", async (_name, kind, phases) => {
      chain.unpriced = { [kind]: Object.fromEntries(phases.map(phase => [phase, Infinity])) };

      await expect(estimateSolanaStakeDepositMax(solanaAccount(10 * SOL))).rejects.toMatchObject({
        name: "SolanaStakeDepositEstimateError",
        reason: "fee_unavailable",
      });
    });

    it("quotes the fees that the retry on a new blockhash got", async () => {
      const account = solanaAccount(10 * SOL);
      const expected = await estimateSolanaStakeDepositMax(account);

      chain.unpriced = {
        create: { prepare: 1 },
        undelegate: { prepare: 1 },
        withdraw: { prepare: 1 },
      };
      const max = await estimateSolanaStakeDepositMax(account);

      expect(max.toFixed()).toBe(expected.toFixed());
    });

    it.each<[Phase, MessageKind[]]>([
      ["estimate", ["create", "undelegate", "withdraw"]],
      ["validate", ["undelegate", "withdraw"]],
    ])(
      "keeps the quote of the prepared fees when only the %s step lacked a network fee",
      async (phase, kinds) => {
        const account = solanaAccount(10 * SOL);
        const expected = await estimateSolanaStakeDepositMax(account);

        chain.unpriced = Object.fromEntries(kinds.map(kind => [kind, { [phase]: Infinity }]));
        const max = await estimateSolanaStakeDepositMax(account);
        chain.unpriced = {};

        expect(max.toFixed()).toBe(expected.toFixed());
        expect(await amountErrorOf(account, max)).toBeUndefined();
      },
    );
  });

  describe("a zero that no unavailable component can change", () => {
    it("answers zero, not a failure, below the stake account rent while the unstake fees cannot be priced", async () => {
      chain.failing.unstakeFees = ["estimate", "prepare", "validate"];

      await expect(estimateSolanaStakeDepositMax(solanaAccount(chain.rent - 1))).resolves.toEqual(
        new BigNumber(0),
      );
    });

    it.each([-1, 0, 1])(
      "answers what a healthy network answers when only the estimation could not price the unstake reserve (%s lamport around the costs)",
      async around => {
        const account = solanaAccount(FEE_WITH_UNSTAKE_RESERVE + chain.rent + around);
        const expected = await estimateSolanaStakeDepositMax(account);

        chain.failing.unstakeFees = ["estimate"];
        const max = await estimateSolanaStakeDepositMax(account);

        expect(max.toFixed()).toBe(expected.toFixed());
      },
    );
  });

  describe("an estimation that comes back incomplete", () => {
    it.each<[string, string, (prepared: PreparedShape) => PreparedShape]>([
      ["without a fee", "fee_unavailable", prepared => ({ ...prepared, fees: null })],
      [
        "with a fee of zero",
        "fee_unavailable",
        prepared => ({ ...prepared, fees: new BigNumber(0) }),
      ],
      [
        "with a fee that is not an amount",
        "fee_unavailable",
        prepared => ({ ...prepared, fees: "?" }),
      ],
      [
        "without any fee parameter",
        "unstake_reserve_unavailable",
        prepared => ({ ...prepared, feeParameters: undefined }),
      ],
      [
        "with a reserve that is not a whole amount",
        "unstake_reserve_unavailable",
        prepared => withReserve(prepared, "12.5"),
      ],
      [
        "with a reserve that is not a number",
        "unstake_reserve_unavailable",
        prepared => withReserve(prepared, {}),
      ],
      [
        "with a reserve below the fee",
        "unstake_reserve_unavailable",
        prepared => withReserve(prepared, "1"),
      ],
      [
        "without the rent",
        "rent_unavailable",
        prepared => ({ ...prepared, stakeAccountRent: undefined }),
      ],
      [
        "with a rent of zero",
        "rent_unavailable",
        prepared => ({ ...prepared, stakeAccountRent: new BigNumber(0) }),
      ],
    ])("rejects a prepared transaction %s", async (_name, reason, reshape) => {
      chain.reshapePrepared = reshape;

      await expect(estimateSolanaStakeDepositMax(solanaAccount(10 * SOL))).rejects.toMatchObject({
        reason,
      });
    });

    it.each<[string, (reserve: unknown) => unknown]>([
      ["a string", reserve => String(reserve)],
      ["a number", reserve => Number(reserve)],
      ["a bigint", reserve => BigInt(String(reserve))],
    ])("reads the reserve of the estimation as %s", async (_name, convert) => {
      const account = solanaAccount(10 * SOL);
      const expected = await estimateSolanaStakeDepositMax(account);

      chain.reshapePrepared = prepared =>
        withReserve(prepared, convert(prepared.feeParameters?.reserve));

      await expect(estimateSolanaStakeDepositMax(account)).resolves.toEqual(expected);
    });

    it("answers zero when the prepared estimation prices more than the balance holds", async () => {
      chain.reshapePrepared = prepared => withReserve(prepared, 100 * SOL);

      await expect(estimateSolanaStakeDepositMax(solanaAccount(10 * SOL))).resolves.toEqual(
        new BigNumber(0),
      );
    });
  });

  describe("estimation and validation that disagree", () => {
    it("does not quote the amount of an estimation that saw no unstake reserve when the preparation sees it", async () => {
      const account = solanaAccount(10 * SOL);
      const expected = await estimateSolanaStakeDepositMax(account);

      chain.failing.unstakeFees = ["estimate"];
      const max = await estimateSolanaStakeDepositMax(account);
      chain.failing.unstakeFees = [];

      expect(max.toFixed()).toBe(expected.toFixed());
      expect(await amountErrorOf(account, max)).toBeUndefined();
    });

    it("does not quote it either when the validation saw no reserve, which would let the amount through", async () => {
      const account = solanaAccount(10 * SOL);
      const expected = await estimateSolanaStakeDepositMax(account);

      chain.failing.unstakeFees = ["estimate", "validate"];
      const max = await estimateSolanaStakeDepositMax(account);
      chain.failing.unstakeFees = [];

      expect(max.toFixed()).toBe(expected.toFixed());
      expect(await amountErrorOf(account, max)).toBeUndefined();
    });

    it("keeps the rent in the quote when the validation saw none", async () => {
      const account = solanaAccount(10 * SOL);
      const expected = await estimateSolanaStakeDepositMax(account);

      chain.failing.rent = ["validate"];
      const max = await estimateSolanaStakeDepositMax(account);
      chain.failing.rent = [];

      expect(max.toFixed()).toBe(expected.toFixed());
      expect(await amountErrorOf(account, max)).toBeUndefined();
    });

    it("rejects the amount that the host validation refuses because a fee rose after the preparation", async () => {
      chain.feeBump = { validate: 1_000 };

      await expect(estimateSolanaStakeDepositMax(solanaAccount(10 * SOL))).rejects.toMatchObject({
        name: "SolanaStakeDepositEstimateError",
        reason: "candidate_refused",
      });
    });
  });

  describe("the minimum delegation", () => {
    it("is not needed to answer: an RPC that cannot tell it still gives the maximum", async () => {
      const account = solanaAccount(10 * SOL);
      const expected = await estimateSolanaStakeDepositMax(account);

      chain.failing.minimumDelegation = ["estimate", "prepare", "validate"];
      const max = await estimateSolanaStakeDepositMax(account);

      expect(max.toFixed()).toBe(expected.toFixed());
    });
  });
});
