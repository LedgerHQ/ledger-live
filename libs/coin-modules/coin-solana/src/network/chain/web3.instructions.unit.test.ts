import { getExtraAccountMetasEncoder } from "@solana-program/token-2022";
import {
  address as toAddress,
  getAddressEncoder,
  type Instruction,
  isSignerRole,
  isWritableRole,
} from "@solana/kit";
import { BUILDER_GOLDEN } from "../../__tests__/fixtures/instructionBuilders.golden.fixture";
import type { ChainAPI } from "../index";
import { UserInputType } from "../../types";
import { PARSED_PROGRAMS } from "./program/constants";
import { compileUnsignedTransaction } from "./transaction";
import {
  buildApproveTransactionInstructions,
  buildCreateAssociatedTokenAccountInstruction,
  buildRevokeTransactionInstructions,
  buildStakeCreateAccountInstructions,
  buildStakeDelegateInstructions,
  buildStakeSplitInstructions,
  buildStakeUndelegateInstructions,
  buildStakeWithdrawInstructions,
  buildTokenTransferInstructions,
  buildTransferInstructions,
} from "./web3";

const OWNER = "5ZWj7a1f8tWkjBESHKgrLmXshuXxqeY9SYcfbshpAqPG";
const OTHER = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const MINT = "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs";
const SOURCE_ATA = "Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr";
const DESTINATION_ATA = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const VOTE = "Vote111111111111111111111111111111111111111";
const STAKE = "6Wc1m5Vq7pN1cGpvBX4NGdMYo1m1cYTTb1uEEmhD3Q7p";
const HOOK_PROGRAM = "4Q8dJ5aUjEzSxgJ1Wc2oKEn5sPVydTX2g2Z8KEGVu8Bg";
const HOOK_VALIDATION_ACCOUNT = "9ooB3gxiobVNwnxhNbN3bimGEEhpgLg2695b6JvKTECX";
const HOOK_EXTRA_ACCOUNT = "3xxDCjN8s6MgNHwdRExRLa6gHmmRTWPnRRKarBrCh9oE";
const BLOCKHASH = "EEbZs6DmDyDjucyYbo3LwVJU7pQYuVopYcYTSEZXskW3";
const COMPUTE_UNIT_MARGIN = 0.1;

const MINT_BASE_LENGTH = 165;
const MINT_ACCOUNT_TYPE = 1;
const TRANSFER_HOOK_EXTENSION_TYPE = 14;
const TRANSFER_HOOK_EXTENSION_LENGTH = 64;

const addressBytes = (value: string) => Buffer.from(getAddressEncoder().encode(toAddress(value)));

function mintBytes(hookProgram?: string): Buffer {
  const base = Buffer.alloc(MINT_BASE_LENGTH + 1);
  base.writeUInt8(6, 44);
  base.writeUInt8(1, 45);
  base.writeUInt8(MINT_ACCOUNT_TYPE, MINT_BASE_LENGTH);
  if (hookProgram === undefined) {
    return base;
  }
  const extension = Buffer.alloc(4 + TRANSFER_HOOK_EXTENSION_LENGTH);
  extension.writeUInt16LE(TRANSFER_HOOK_EXTENSION_TYPE, 0);
  extension.writeUInt16LE(TRANSFER_HOOK_EXTENSION_LENGTH, 2);
  addressBytes(OWNER).copy(extension, 4);
  addressBytes(hookProgram).copy(extension, 36);
  return Buffer.concat([base, extension]);
}

const HOOK_VALIDATION_DATA = Buffer.from(
  getExtraAccountMetasEncoder().encode([
    {
      config: { __kind: "Literal", address: toAddress(HOOK_EXTRA_ACCOUNT) },
      isSigner: false,
      isWritable: true,
    },
    {
      config: {
        __kind: "ProgramPda",
        seeds: [
          { __kind: "Literal", bytes: new TextEncoder().encode("seed") },
          { __kind: "AccountKey", index: 0 },
          { __kind: "InstructionData", index: 8, length: 8 },
        ],
      },
      isSigner: false,
      isWritable: false,
    },
    {
      config: {
        __kind: "AccountPda",
        accountIndex: 3,
        seeds: [{ __kind: "AccountData", accountIndex: 0, dataIndex: 32, length: 32 }],
      },
      isSigner: true,
      isWritable: true,
    },
    {
      config: {
        __kind: "PubkeyData",
        pubkeyData: { __kind: "AccountData", accountIndex: 0, dataIndex: 32 },
      },
      isSigner: false,
      isWritable: false,
    },
    {
      config: { __kind: "Literal", address: toAddress(OWNER) },
      isSigner: true,
      isWritable: true,
    },
  ]),
);

const accountsOf = (withHook: boolean) =>
  new Map<string, Buffer>([
    [MINT, withHook ? mintBytes(HOOK_PROGRAM) : mintBytes()],
    [SOURCE_ATA, Buffer.from(Array.from({ length: 165 }, (_, index) => index % 251))],
    ...(withHook ? [[HOOK_VALIDATION_ACCOUNT, HOOK_VALIDATION_DATA] as [string, Buffer]] : []),
  ]);

const apiWith = (withHook: boolean) => {
  const accounts = accountsOf(withHook);
  return {
    config: { endpoint: "", minPriorityFee: 3 },
    getRecentPrioritizationFees: async () => [
      { slot: 1, prioritizationFee: 7 },
      { slot: 2, prioritizationFee: 10 },
    ],
    getSimulationComputeUnits: async () => 451,
    getAccountBytes: async (address: string) => {
      const data = accounts.get(address);
      return data === undefined ? null : new Uint8Array(data);
    },
  } as unknown as ChainAPI;
};

const recipient = (shouldCreateAsAssociatedTokenAccount: boolean) => ({
  walletAddress: OTHER,
  tokenAccAddress: DESTINATION_ATA,
  shouldCreateAsAssociatedTokenAccount,
  userInputType: UserInputType.ATA,
});

const tokenTransfer = (
  tokenProgram: "spl-token" | "spl-token-2022",
  createsAccount: boolean,
  memo?: string,
) => ({
  kind: "token.transfer" as const,
  ownerAddress: OWNER,
  ownerAssociatedTokenAccountAddress: SOURCE_ATA,
  recipientDescriptor: recipient(createsAccount),
  amount: 1000,
  mintAddress: MINT,
  mintDecimals: 6,
  tokenId: MINT,
  ...(memo === undefined ? {} : { memo }),
  tokenProgram,
  ...(tokenProgram === PARSED_PROGRAMS.SPL_TOKEN_2022
    ? {
        extensions: {
          transferFee: {
            maxTransferFee: 1_000_000,
            transferFee: 10,
            feePercent: 1,
            feeBps: 100,
            transferAmountIncludingFee: 1010,
            transferAmountExcludingFee: 1000,
          },
        },
      }
    : {}),
});

type Case = {
  name: string;
  withHook: boolean;
  build: (api: ChainAPI) => Promise<Instruction[]>;
};

const tokenTransferCases = (["spl-token", "spl-token-2022"] as const).flatMap(program =>
  [false, true].flatMap(createsAccount =>
    [undefined, "m"].flatMap(memo =>
      (program === PARSED_PROGRAMS.SPL_TOKEN_2022 ? [false, true] : [false]).map(
        (withHook): Case => ({
          name: `token.transfer ${program} create=${createsAccount} memo=${memo} hook=${withHook}`,
          withHook,
          build: api =>
            buildTokenTransferInstructions(
              api,
              tokenTransfer(program, createsAccount, memo),
              COMPUTE_UNIT_MARGIN,
            ),
        }),
      ),
    ),
  ),
);

const tokenAuthorityCases = (["spl-token", "spl-token-2022"] as const).flatMap(program => [
  {
    name: `approve ${program}`,
    withHook: false,
    build: (api: ChainAPI) =>
      buildApproveTransactionInstructions(
        api,
        {
          kind: "token.approve",
          account: SOURCE_ATA,
          mintAddress: MINT,
          recipientDescriptor: recipient(false),
          owner: OWNER,
          amount: 42,
          decimals: 6,
          tokenProgram: program,
        },
        COMPUTE_UNIT_MARGIN,
      ),
  },
  {
    name: `revoke ${program}`,
    withHook: false,
    build: (api: ChainAPI) =>
      buildRevokeTransactionInstructions(
        api,
        { kind: "token.revoke", account: SOURCE_ATA, owner: OWNER, tokenProgram: program },
        COMPUTE_UNIT_MARGIN,
      ),
  },
  {
    name: `createATA ${program}`,
    withHook: false,
    build: (api: ChainAPI) =>
      buildCreateAssociatedTokenAccountInstruction(
        api,
        {
          kind: "token.createATA",
          owner: OWNER,
          mint: MINT,
          associatedTokenAccountAddress: DESTINATION_ATA,
          tokenProgram: program,
        },
        COMPUTE_UNIT_MARGIN,
      ),
  },
]);

const CASES: Case[] = [
  {
    name: "transfer+memo",
    withHook: false,
    build: api =>
      buildTransferInstructions(
        api,
        { kind: "transfer", sender: OWNER, recipient: OTHER, amount: 1234567, memo: "héllo ✓" },
        COMPUTE_UNIT_MARGIN,
      ),
  },
  {
    name: "transfer",
    withHook: false,
    build: api =>
      buildTransferInstructions(
        api,
        { kind: "transfer", sender: OWNER, recipient: OTHER, amount: 5 },
        COMPUTE_UNIT_MARGIN,
      ),
  },
  ...tokenTransferCases,
  ...tokenAuthorityCases,
  {
    name: "stake.delegate",
    withHook: false,
    build: api =>
      buildStakeDelegateInstructions(
        api,
        {
          kind: "stake.delegate",
          authorizedAccAddr: OWNER,
          stakeAccAddr: STAKE,
          voteAccAddr: VOTE,
        },
        COMPUTE_UNIT_MARGIN,
      ),
  },
  {
    name: "stake.undelegate",
    withHook: false,
    build: api =>
      buildStakeUndelegateInstructions(
        api,
        { kind: "stake.undelegate", authorizedAccAddr: OWNER, stakeAccAddr: STAKE },
        COMPUTE_UNIT_MARGIN,
      ),
  },
  {
    name: "stake.withdraw",
    withHook: false,
    build: api =>
      buildStakeWithdrawInstructions(
        api,
        {
          kind: "stake.withdraw",
          authorizedAccAddr: OWNER,
          stakeAccAddr: STAKE,
          toAccAddr: OTHER,
          amount: 987654321,
        },
        COMPUTE_UNIT_MARGIN,
      ),
  },
  {
    name: "stake.split",
    withHook: false,
    build: api =>
      buildStakeSplitInstructions(
        api,
        {
          kind: "stake.split",
          authorizedAccAddr: OWNER,
          stakeAccAddr: STAKE,
          seed: "stake:abc123",
          amount: 5_000_000_000,
          splitStakeAccAddr: DESTINATION_ATA,
        },
        COMPUTE_UNIT_MARGIN,
      ),
  },
  {
    name: "stake.createAccount",
    withHook: false,
    build: api =>
      buildStakeCreateAccountInstructions(
        api,
        {
          kind: "stake.createAccount",
          fromAccAddress: OWNER,
          stakeAccAddress: STAKE,
          seed: "stake:abc123",
          amount: 1_000_000_000,
          stakeAccRentExemptAmount: 2282880,
          delegate: { voteAccAddress: VOTE },
        },
        COMPUTE_UNIT_MARGIN,
      ),
  },
];

const describeAccounts = (instruction: Instruction) => ({
  program: instruction.programAddress,
  keys: (instruction.accounts ?? []).map(
    ({ address, role }) =>
      `${address}:${isSignerRole(role) ? "S" : "-"}${isWritableRole(role) ? "W" : "-"}`,
  ),
  data: Buffer.from(instruction.data ?? new Uint8Array()).toString("hex"),
});

describe("instruction builders", () => {
  it.each(CASES)(
    "builds the instructions web3.js and spl-token built for $name",
    async ({ name, withHook, build }) => {
      const instructions = await build(apiWith(withHook));

      expect(instructions.map(describeAccounts)).toEqual(BUILDER_GOLDEN[name].instructions);
    },
  );

  it.each(CASES)(
    "compiles $name to the message bytes web3.js compiled",
    async ({ name, withHook, build }) => {
      const instructions = await build(apiWith(withHook));

      const { messageBytes } = compileUnsignedTransaction({
        payer: OWNER,
        blockhash: BLOCKHASH,
        instructions,
      });

      expect(Buffer.from(messageBytes).toString("hex")).toBe(BUILDER_GOLDEN[name].message);
    },
  );
});
