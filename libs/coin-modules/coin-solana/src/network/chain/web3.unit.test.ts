import {
  COMPUTE_BUDGET_PROGRAM_ADDRESS,
  ComputeBudgetInstruction,
  identifyComputeBudgetInstruction,
} from "@solana-program/compute-budget";
import { STAKE_PROGRAM_ADDRESS } from "@solana-program/stake";
import { getTransferSolInstruction } from "@solana-program/system";
import { TOKEN_2022_PROGRAM_ADDRESS, TOKEN_PROGRAM_ADDRESS } from "@solana-program/token-2022";
import { address as toAddress, createNoopSigner, type Instruction } from "@solana/kit";
import BigNumber from "bignumber.js";
import { PublicKey, VersionedTransaction } from "@solana/web3.js";
import { PARSED_PROGRAMS } from "./program/constants";
import type { ChainAPI } from "../index";
import {
  appendMaybePriorityFeeInstructions,
  buildCreateAssociatedTokenAccountInstruction,
  buildRevokeTransactionInstructions,
  buildStakeCreateAccountInstructions,
  getPriorityFee,
  getTokenAccruedInterestDelta,
  getStakeAccountAddressWithSeed,
} from "./web3";

const OWNER = "7V4CBuNyQaAhZVHf3fgsNxpk32bR61XRVZuAdR7isRu9";
const MINT = "63LfDmNb3MQ8mw9MtZ2To9bEA2M71kZUUGq5tiJxcqj9";
const ATA = "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ";

const mockApi = (fees: number[], minPriorityFee?: number) =>
  ({
    config: { endpoint: "", minPriorityFee },
    getRecentPrioritizationFees: jest
      .fn()
      .mockResolvedValue(fees.map(prioritizationFee => ({ slot: 0, prioritizationFee }))),
    getSimulationComputeUnits: jest.fn().mockResolvedValue(null),
  }) as unknown as ChainAPI;

describe("getPriorityFee", () => {
  it.each([
    ["falls back to the default floor when the median is 0", [0, 0, 0], undefined, 10_000],
    ["falls back to the default floor when there is no sample", [], undefined, 10_000],
    ["uses the configured floor", [0], 25_000, 25_000],
    ["keeps a median above the floor", [50_000], undefined, 50_000],
    ["takes the middle sample of an odd count", [0, 90_000, 30_000], undefined, 30_000],
    [
      "averages the two middle samples of an even count",
      [0, 20_000, 40_000, 90_000],
      undefined,
      30_000,
    ],
    ["rounds a fractional median up to an integer", [20_001, 20_002], undefined, 20_002],
    ["ignores a non-positive configured floor", [0], 0, 10_000],
  ])("%s", async (_, fees, minPriorityFee, expected) => {
    expect(await getPriorityFee(mockApi(fees, minPriorityFee), [OWNER])).toBe(expected);
  });
});

describe("buildCreateAssociatedTokenAccountInstruction", () => {
  it.each([
    [PARSED_PROGRAMS.SPL_TOKEN, TOKEN_PROGRAM_ADDRESS],
    [PARSED_PROGRAMS.SPL_TOKEN_2022, TOKEN_2022_PROGRAM_ADDRESS],
  ] as const)("creates the account under %s", async (tokenProgram, expected) => {
    // The compute-unit price instruction is prepended, so the ATA creation is the last one.
    const [, instruction] = await buildCreateAssociatedTokenAccountInstruction(
      mockApi([]),
      {
        kind: "token.createATA",
        owner: OWNER,
        mint: MINT,
        associatedTokenAccountAddress: ATA,
        tokenProgram,
      },
      0.1,
    );

    expect(instruction.accounts?.some(account => account.address === expected)).toBe(true);
  });
});

const computeBudgetOf = (instructions: Instruction[]) =>
  instructions
    .filter(ix => ix.programAddress === COMPUTE_BUDGET_PROGRAM_ADDRESS)
    .map(
      ix => ComputeBudgetInstruction[identifyComputeBudgetInstruction(ix.data ?? new Uint8Array())],
    );

describe("priority fee accounts", () => {
  it("prices the fee on the writable accounts only", async () => {
    const api = mockApi([]);

    await buildRevokeTransactionInstructions(
      api,
      { kind: "token.revoke", account: ATA, owner: OWNER, tokenProgram: PARSED_PROGRAMS.SPL_TOKEN },
      0.1,
    );

    expect(api.getRecentPrioritizationFees).toHaveBeenCalledWith([ATA]);
  });
});

describe("appendMaybePriorityFeeInstructions", () => {
  const transfer = () =>
    getTransferSolInstruction({
      source: createNoopSigner(toAddress(OWNER)),
      destination: toAddress(ATA),
      amount: 1,
    });

  it.each([
    [2, ["SetComputeUnitLimit", "SetComputeUnitPrice"], 1],
    // A stake creation with its delegation, or a token transfer creating the recipient account
    // with a memo.
    [3, ["SetComputeUnitPrice"], 0],
  ])(
    "keeps %i instructions within the 4 the Nano S app parses",
    async (length, computeBudget, simulations) => {
      const api = mockApi([]);
      jest.mocked(api.getSimulationComputeUnits).mockResolvedValue(1_000);

      const instructions = await appendMaybePriorityFeeInstructions(
        api,
        Array.from({ length }, transfer),
        toAddress(OWNER),
        0.1,
      );

      expect(instructions).toHaveLength(4);
      expect(computeBudgetOf(instructions)).toEqual(computeBudget);
      expect(api.getSimulationComputeUnits).toHaveBeenCalledTimes(simulations);
    },
  );

  it("prices a stake creation with its delegation without a limit", async () => {
    const api = mockApi([]);
    jest.mocked(api.getSimulationComputeUnits).mockResolvedValue(1_000);

    const instructions = await buildStakeCreateAccountInstructions(
      api,
      {
        kind: "stake.createAccount",
        fromAccAddress: OWNER,
        stakeAccAddress: ATA,
        seed: "stake:0",
        amount: 1,
        stakeAccRentExemptAmount: 1,
        delegate: { voteAccAddress: MINT },
      },
      0.1,
    );

    expect(instructions).toHaveLength(4);
    expect(computeBudgetOf(instructions)).toEqual(["SetComputeUnitPrice"]);
  });
});

describe("getStakeAccountAddressWithSeed", () => {
  it.each(["", "stake:0", "a".repeat(32), "é".repeat(16)])(
    "derives the same address as PublicKey.createWithSeed for the seed %j",
    async seed => {
      const expected = await PublicKey.createWithSeed(
        new PublicKey(OWNER),
        seed,
        new PublicKey(STAKE_PROGRAM_ADDRESS),
      );

      expect(await getStakeAccountAddressWithSeed({ fromAddress: OWNER, seed })).toEqual(
        expected.toBase58(),
      );
    },
  );

  it("rejects a seed longer than 32 bytes", async () => {
    await expect(
      getStakeAccountAddressWithSeed({ fromAddress: OWNER, seed: "a".repeat(33) }),
    ).rejects.toThrow("Max seed length exceeded");
  });
});

describe("getTokenAccruedInterestDelta", () => {
  const simulateWith = (data: string) =>
    jest.fn().mockResolvedValue({
      value: { returnData: { data: [Buffer.from(data).toString("base64"), "base64"] } },
    });

  it("simulates the conversion of the amount on the mint, paid by the payer", async () => {
    const simulateTransaction = simulateWith("1.5");
    const api = { simulateTransaction } as unknown as ChainAPI;

    await getTokenAccruedInterestDelta(api, BigNumber(1234), 2, MINT, OWNER);

    const [bytes, options] = simulateTransaction.mock.calls[0];
    const { message } = VersionedTransaction.deserialize(bytes);
    const [instruction] = message.compiledInstructions;
    expect(message.staticAccountKeys.map(key => key.toBase58())).toEqual([
      OWNER,
      TOKEN_2022_PROGRAM_ADDRESS,
      MINT,
    ]);
    expect(Buffer.from(instruction.data).toString("hex")).toBe("17d204000000000000");
    expect(message.recentBlockhash).toBe("11111111111111111111111111111111");
    expect(options).toEqual({ sigVerify: false, replaceRecentBlockhash: true });
  });

  it("returns the interest accrued on the amount", async () => {
    const api = { simulateTransaction: simulateWith("1.5") } as unknown as ChainAPI;

    const delta = await getTokenAccruedInterestDelta(api, BigNumber(100), 2, MINT, OWNER);

    expect(delta).toEqual(BigNumber(50));
  });

  it("returns null when the simulation returns no data", async () => {
    const api = {
      simulateTransaction: jest.fn().mockResolvedValue({ value: { returnData: null } }),
    } as unknown as ChainAPI;

    expect(await getTokenAccruedInterestDelta(api, BigNumber(100), 2, MINT, OWNER)).toBeNull();
  });
});
