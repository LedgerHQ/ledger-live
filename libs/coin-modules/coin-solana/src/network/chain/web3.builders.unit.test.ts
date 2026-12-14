import {
  getExtraAccountMetasEncoder,
  getMintEncoder,
  resolveExtraAccountMetasForExecute,
} from "@solana-program/token-2022";
import {
  address as toAddress,
  getAddressEncoder,
  getProgramDerivedAddress,
  isSignerRole,
  isWritableRole,
  none,
  some,
  type Address,
  type GetAccountInfoApi,
  type Instruction,
  type Rpc,
} from "@solana/kit";
import type { ChainAPI } from "../index";
import { UserInputType } from "../../types";
import {
  buildApproveTransactionInstructions,
  buildStakeDelegateInstructions,
  buildStakeSplitInstructions,
  buildTokenTransferInstructions,
  buildTransferInstructions,
} from "./web3";

const OWNER = "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG";
const OTHER = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const MINT = "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs";
const SOURCE_ATA = "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr";
const DESTINATION = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const VOTE = "Vote111111111111111111111111111111111111111";
const STAKE = "6Wc1m5Vq7pN1cGpvBX4NGdMYo1m1cYTTb1uEEmhD3Q7p";

const COMPUTE_BUDGET_PROGRAM = "ComputeBudget111111111111111111111111111111";
const SYSTEM_PROGRAM = "11111111111111111111111111111111";
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const STAKE_PROGRAM = "Stake11111111111111111111111111111111111111";
const MEMO_PROGRAM = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
const CLOCK_SYSVAR = "SysvarC1ock11111111111111111111111111111111";
const STAKE_HISTORY_SYSVAR = "SysvarStakeHistory1111111111111111111111111";
const STAKE_CONFIG = "StakeConfig11111111111111111111111111111111";

const DEFAULT_PRIORITY_FEE_INSTRUCTION = {
  program: COMPUTE_BUDGET_PROGRAM,
  accounts: [],
  data: "031027000000000000",
};

const api = {
  config: { endpoint: "" },
  getRecentPrioritizationFees: async () => [],
  getSimulationComputeUnits: async () => null,
} as unknown as ChainAPI;

const describeInstruction = (instruction: Instruction) => {
  return {
    program: instruction.programAddress,
    accounts: (instruction.accounts ?? []).map(({ address, role }) => {
      return `${address}:${isSignerRole(role) ? "S" : "-"}${isWritableRole(role) ? "W" : "-"}`;
    }),
    data: Buffer.from(instruction.data ?? new Uint8Array()).toString("hex"),
  };
};

describe("instruction builders", () => {
  it("builds a transfer with its memo after the transfer", async () => {
    const instructions = await buildTransferInstructions(
      api,
      { kind: "transfer", sender: OWNER, recipient: OTHER, amount: 1234567, memo: "héllo ✓" },
      0.1,
    );

    expect(instructions.map(describeInstruction)).toEqual([
      DEFAULT_PRIORITY_FEE_INSTRUCTION,
      {
        program: SYSTEM_PROGRAM,
        accounts: [`${OWNER}:SW`, `${OTHER}:-W`],
        data: "0200000087d6120000000000",
      },
      { program: MEMO_PROGRAM, accounts: [], data: "68c3a96c6c6f20e29c93" },
    ]);
  });

  it("builds a token approval of the amount to the delegate", async () => {
    const instructions = await buildApproveTransactionInstructions(
      api,
      {
        kind: "token.approve",
        account: SOURCE_ATA,
        mintAddress: MINT,
        recipientDescriptor: {
          walletAddress: OTHER,
          tokenAccAddress: DESTINATION,
          shouldCreateAsAssociatedTokenAccount: false,
          userInputType: UserInputType.ATA,
        },
        owner: OWNER,
        amount: 42,
        decimals: 6,
        tokenProgram: "spl-token",
      },
      0.1,
    );

    expect(instructions.map(describeInstruction)).toEqual([
      DEFAULT_PRIORITY_FEE_INSTRUCTION,
      {
        program: TOKEN_PROGRAM,
        accounts: [`${SOURCE_ATA}:-W`, `${MINT}:--`, `${OTHER}:--`, `${OWNER}:S-`],
        data: "0d2a0000000000000006",
      },
    ]);
  });

  it("builds a stake delegation with the sysvar accounts of the legacy layout", async () => {
    const instructions = await buildStakeDelegateInstructions(
      api,
      { kind: "stake.delegate", authorizedAccAddr: OWNER, stakeAccAddr: STAKE, voteAccAddr: VOTE },
      0.1,
    );

    expect(instructions.map(describeInstruction)).toEqual([
      DEFAULT_PRIORITY_FEE_INSTRUCTION,
      {
        program: STAKE_PROGRAM,
        accounts: [
          `${STAKE}:-W`,
          `${VOTE}:--`,
          `${CLOCK_SYSVAR}:--`,
          `${STAKE_HISTORY_SYSVAR}:--`,
          `${STAKE_CONFIG}:--`,
          `${OWNER}:S-`,
        ],
        data: "02000000",
      },
    ]);
  });

  it("builds a stake split as the allocation of the new account then the split of the amount", async () => {
    const instructions = await buildStakeSplitInstructions(
      api,
      {
        kind: "stake.split",
        authorizedAccAddr: OWNER,
        stakeAccAddr: STAKE,
        seed: "stake:abc123",
        amount: 5_000_000_000,
        splitStakeAccAddr: DESTINATION,
      },
      0.1,
    );

    const [priceInstruction, allocation, split] = instructions.map(describeInstruction);
    expect(priceInstruction).toEqual(DEFAULT_PRIORITY_FEE_INSTRUCTION);
    expect(allocation.program).toBe(SYSTEM_PROGRAM);
    expect(allocation.accounts).toEqual([`${DESTINATION}:-W`, `${OWNER}:S-`]);
    expect(allocation.data.slice(0, 8)).toBe("09000000");
    expect(split).toEqual({
      program: STAKE_PROGRAM,
      accounts: [`${STAKE}:-W`, `${DESTINATION}:-W`, `${OWNER}:S-`],
      data: "0300000000f2052a01000000",
    });
  });

  it("builds a token-2022 transfer with the accounts of its transfer hook, then the memo", async () => {
    const hookProgram = toAddress("4Q8dJ5aUjEzSxgJ1Wc2oKEn5sPVydTX2g2Z8KEGVu8Bg");
    const hookAccount = toAddress("3xxDCjN8s6MgNHwdRExRLa6gHmmRTWPnRRKarBrCh9oE");
    const [validationAccount] = await getProgramDerivedAddress({
      programAddress: hookProgram,
      seeds: [
        new TextEncoder().encode("extra-account-metas"),
        Uint8Array.from(getAddressEncoder().encode(toAddress(MINT))),
      ],
    });
    const accounts = new Map<Address, Uint8Array>([
      [
        toAddress(MINT),
        Uint8Array.from(
          getMintEncoder().encode({
            mintAuthority: none(),
            supply: 0n,
            decimals: 6,
            isInitialized: true,
            freezeAuthority: none(),
            extensions: some([
              { __kind: "TransferHook", authority: toAddress(OWNER), programId: hookProgram },
            ]),
          }),
        ),
      ],
      [
        validationAccount,
        Uint8Array.from(
          getExtraAccountMetasEncoder().encode([
            {
              config: { __kind: "Literal", address: hookAccount },
              isSigner: false,
              isWritable: true,
            },
          ]),
        ),
      ],
    ]);
    const rpc = {
      getAccountInfo: (address: Address) => {
        return {
          send: async () => {
            const data = accounts.get(address);
            return {
              value:
                data === undefined
                  ? null
                  : {
                      data: [Buffer.from(data).toString("base64"), "base64"],
                      executable: false,
                      lamports: 1n,
                      owner: hookProgram,
                      space: BigInt(data.length),
                    },
            };
          },
        };
      },
    } as unknown as Rpc<GetAccountInfoApi>;
    const hookApi = {
      ...api,
      getAccountBytes: async (address: Address) => accounts.get(address) ?? null,
      resolveTransferHookAccounts: ({
        hookProgram: transferHookProgramAddress,
        ...input
      }: Parameters<ChainAPI["resolveTransferHookAccounts"]>[0]) =>
        resolveExtraAccountMetasForExecute({ rpc, transferHookProgramAddress, ...input }),
    } as unknown as ChainAPI;

    const instructions = await buildTokenTransferInstructions(
      hookApi,
      {
        kind: "token.transfer",
        ownerAddress: OWNER,
        ownerAssociatedTokenAccountAddress: SOURCE_ATA,
        recipientDescriptor: {
          walletAddress: OTHER,
          tokenAccAddress: DESTINATION,
          shouldCreateAsAssociatedTokenAccount: false,
          userInputType: UserInputType.ATA,
        },
        amount: 1000,
        mintAddress: MINT,
        mintDecimals: 6,
        tokenId: MINT,
        memo: "m",
        tokenProgram: "spl-token-2022",
      },
      0.1,
    );

    const [, transfer, memo] = instructions.map(describeInstruction);
    expect(transfer.accounts).toEqual([
      `${SOURCE_ATA}:-W`,
      `${MINT}:--`,
      `${DESTINATION}:-W`,
      `${OWNER}:S-`,
      `${hookAccount}:-W`,
      `${hookProgram}:--`,
      `${validationAccount}:--`,
    ]);
    expect(memo).toEqual({ program: MEMO_PROGRAM, accounts: [], data: "6d" });
  });
});
