import {
  getSetComputeUnitLimitInstruction,
  getSetComputeUnitPriceInstruction,
} from "@solana-program/compute-budget";
import {
  STAKE_PROGRAM_ADDRESS,
  getDeactivateInstructionDataEncoder,
  getDelegateStakeInstructionDataEncoder,
  getInitializeInstructionDataEncoder,
  getSplitInstruction,
  getWithdrawInstructionDataEncoder,
} from "@solana-program/stake";
import {
  getAllocateWithSeedInstruction,
  getCreateAccountWithSeedInstruction,
  getTransferSolInstruction,
  SYSTEM_PROGRAM_ADDRESS,
} from "@solana-program/system";
import {
  getAmountToUiAmountInstruction,
  getApproveCheckedInstruction,
  getCreateAssociatedTokenInstruction,
  getMintDecoder,
  getRevokeInstruction,
  getTransferCheckedInstruction,
  getTransferCheckedWithFeeInstruction,
  TOKEN_2022_PROGRAM_ADDRESS,
} from "@solana-program/token-2022";
import {
  type AccountMeta,
  AccountRole,
  type Address,
  address as toAddress,
  createNoopSigner,
  type Instruction,
  isWritableRole,
  unwrapOption,
} from "@solana/kit";
import type { ParsedAccountData } from "./account/parsedAccountData";
import BigNumber from "bignumber.js";
import uniq from "lodash/uniq";
import { getTokenAccountProgramId } from "../../helpers/token";
import { createAddressWithSeed } from "../../helpers/pda";
import {
  StakeCreateAccountCommand,
  StakeDelegateCommand,
  StakeSplitCommand,
  StakeUndelegateCommand,
  StakeWithdrawCommand,
  TokenCreateApproveCommand,
  TokenCreateATACommand,
  TokenCreateRevokeCommand,
  TokenTransferCommand,
  TransferCommand,
} from "../../types";
import { DEFAULT_MIN_PRIORITY_FEE } from "../../constants";
import { median } from "../../utils";
import {
  parseTokenAccountInfo,
  tryParseAsTokenAccount,
  tryParseAsVoteAccount,
  tryParseAsMintAccount,
} from "./account";
import { parseStakeAccountInfo } from "./account/parser";
import { StakeAccountInfo } from "./account/stake";
import { MintAccountInfo, TokenAccountInfo } from "./account/token";
import { VoteAccountInfo } from "./account/vote";
import { PARSED_PROGRAMS } from "./program/constants";
import { ChainAccount, ChainAPI } from ".";
import type { ProgramAccount } from "./rpc/program-accounts";
import { resolveTransferHookAccounts } from "./transferHook";
import { compileUnsignedTransaction, serializeTransaction } from "./transaction";

const MEMO_PROGRAM_ADDRESS = toAddress("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
const SYSVAR_CLOCK_ADDRESS = toAddress("SysvarC1ock11111111111111111111111111111111");
const SYSVAR_RENT_ADDRESS = toAddress("SysvarRent111111111111111111111111111111111");
export const SYSVAR_STAKE_HISTORY_ADDRESS = toAddress(
  "SysvarStakeHistory1111111111111111111111111",
);
const STAKE_CONFIG_ADDRESS = toAddress("StakeConfig11111111111111111111111111111111");
const STAKE_ACCOUNT_SPACE = 200;

export type ParsedOnChainTokenAccount = {
  pubkey: string;
  account: ChainAccount & { data: ParsedAccountData };
};

type ParsedOnChainStakeAccount = ProgramAccount;

export type ParsedOnChainTokenAccountWithInfo = {
  onChainAcc: ParsedOnChainTokenAccount;
  info: TokenAccountInfo;
};

export type ParsedOnChainMintWithInfo = {
  onChainAcc: ChainAccount & { data: ParsedAccountData };
  info: MintAccountInfo;
};

export type ParsedOnChainStakeAccountWithInfo = {
  onChainAcc: ParsedOnChainStakeAccount;
  info: StakeAccountInfo;
};

export function toTokenAccountWithInfo(
  onChainAcc: ParsedOnChainTokenAccount,
): ParsedOnChainTokenAccountWithInfo {
  const parsedInfo = onChainAcc.account.data.parsed.info;
  const info = parseTokenAccountInfo(parsedInfo);
  return { onChainAcc, info };
}

export function toStakeAccountWithInfo(
  onChainAcc: ParsedOnChainStakeAccount,
): ParsedOnChainStakeAccountWithInfo | undefined {
  if ("parsed" in onChainAcc.account.data) {
    const parsedInfo = onChainAcc.account.data.parsed.info;
    const info = parseStakeAccountInfo(parsedInfo);
    return { onChainAcc, info };
  }
  return undefined;
}

const readonly = (address: Address): AccountMeta => ({ address, role: AccountRole.READONLY });
const writable = (address: Address): AccountMeta => ({ address, role: AccountRole.WRITABLE });
const readonlySigner = (address: Address): AccountMeta => ({
  address,
  role: AccountRole.READONLY_SIGNER,
});

const buildMemoInstruction = (memo: string): Instruction => {
  return { programAddress: MEMO_PROGRAM_ADDRESS, data: new TextEncoder().encode(memo) };
};

const buildStakeInstruction = (accounts: AccountMeta[], data: Uint8Array): Instruction => {
  return { programAddress: STAKE_PROGRAM_ADDRESS, accounts, data };
};

const buildStakeDelegateInstruction = (
  stake: Address,
  vote: Address,
  authority: Address,
): Instruction => {
  return buildStakeInstruction(
    [
      writable(stake),
      readonly(vote),
      readonly(SYSVAR_CLOCK_ADDRESS),
      readonly(SYSVAR_STAKE_HISTORY_ADDRESS),
      readonly(STAKE_CONFIG_ADDRESS),
      readonlySigner(authority),
    ],
    Uint8Array.from(getDelegateStakeInstructionDataEncoder().encode({})),
  );
};

const buildCreateAssociatedTokenInstruction = ({
  payer,
  associatedTokenAccount,
  owner,
  mint,
  tokenProgram,
}: {
  payer: Address;
  associatedTokenAccount: Address;
  owner: Address;
  mint: Address;
  tokenProgram: Address;
}): Instruction => {
  return {
    ...getCreateAssociatedTokenInstruction({
      payer: createNoopSigner(payer),
      ata: associatedTokenAccount,
      owner,
      mint,
      tokenProgram,
    }),
    data: new Uint8Array(),
  };
};

export const buildTransferInstructions = async (
  api: ChainAPI,
  { sender, recipient, amount, memo }: TransferCommand,
  computeUnitMargin: number,
): Promise<Instruction[]> => {
  const fromAddress = toAddress(sender);

  const instructions: Instruction[] = [
    getTransferSolInstruction({
      source: createNoopSigner(fromAddress),
      destination: toAddress(recipient),
      amount,
    }),
  ];

  if (memo) {
    instructions.push(buildMemoInstruction(memo));
  }

  return appendMaybePriorityFeeInstructions(api, instructions, fromAddress, computeUnitMargin);
};

const getTransferHookProgram = async (
  api: ChainAPI,
  mintAddress: Address,
): Promise<Address | undefined> => {
  const mintBytes = await api.getAccountBytes(mintAddress);
  if (mintBytes === null) {
    throw new Error(`Cannot resolve mint account for ${mintAddress}`);
  }
  const transferHook = (unwrapOption(getMintDecoder().decode(mintBytes).extensions) ?? []).find(
    ext => ext.__kind === "TransferHook",
  );
  return transferHook?.programId;
};

const buildToken2022TransferInstruction = async (
  api: ChainAPI,
  {
    source,
    mint,
    destination,
    owner,
    amount,
    decimals,
    fee,
  }: {
    source: Address;
    mint: Address;
    destination: Address;
    owner: Address;
    amount: bigint;
    decimals: number;
    fee: bigint;
  },
): Promise<Instruction> => {
  const instruction = getTransferCheckedWithFeeInstruction(
    { source, mint, destination, authority: createNoopSigner(owner), amount, decimals, fee },
    { programAddress: TOKEN_2022_PROGRAM_ADDRESS },
  );
  const hookProgram = await getTransferHookProgram(api, mint);
  if (hookProgram === undefined) {
    return instruction;
  }
  const hookAccounts = await resolveTransferHookAccounts(api, {
    hookProgram,
    source,
    mint,
    destination,
    owner,
    amount,
  });
  return { ...instruction, accounts: [...instruction.accounts, ...hookAccounts] };
};

export const buildTokenTransferInstructions = async (
  api: ChainAPI,
  command: TokenTransferCommand,
  computeUnitMargin: number,
): Promise<Instruction[]> => {
  const {
    ownerAddress,
    ownerAssociatedTokenAccountAddress,
    amount,
    recipientDescriptor,
    mintAddress,
    mintDecimals,
    memo,
    tokenProgram,
    extensions,
  } = command;
  const owner = toAddress(ownerAddress);
  const source = toAddress(ownerAssociatedTokenAccountAddress);
  const destination = toAddress(recipientDescriptor.tokenAccAddress);
  const destinationOwner = toAddress(recipientDescriptor.walletAddress);
  const mint = toAddress(mintAddress);
  const programAddress = getTokenAccountProgramId(tokenProgram);

  const instructions: Instruction[] = [];

  if (recipientDescriptor.shouldCreateAsAssociatedTokenAccount) {
    instructions.push(
      buildCreateAssociatedTokenInstruction({
        payer: owner,
        associatedTokenAccount: destination,
        owner: destinationOwner,
        mint,
        tokenProgram: programAddress,
      }),
    );
  }

  const transferFeeCalculated = extensions?.transferFee;
  const transferIx =
    tokenProgram === PARSED_PROGRAMS.SPL_TOKEN_2022
      ? await buildToken2022TransferInstruction(api, {
          source,
          mint,
          destination,
          owner,
          amount: BigInt(transferFeeCalculated?.transferAmountIncludingFee || amount),
          decimals: mintDecimals,
          fee: BigInt(transferFeeCalculated?.transferFee ?? 0),
        })
      : getTransferCheckedInstruction(
          {
            source,
            mint,
            destination,
            authority: createNoopSigner(owner),
            amount,
            decimals: mintDecimals,
          },
          { programAddress },
        );

  instructions.push(transferIx);

  if (memo) {
    instructions.push(buildMemoInstruction(memo));
  }

  return appendMaybePriorityFeeInstructions(api, instructions, owner, computeUnitMargin);
};

export const buildApproveTransactionInstructions = async (
  api: ChainAPI,
  {
    account,
    mintAddress,
    recipientDescriptor,
    owner,
    amount,
    decimals,
    tokenProgram,
  }: TokenCreateApproveCommand,
  computeUnitMargin: number,
): Promise<Instruction[]> => {
  const ownerAddress = toAddress(owner);

  const instructions: Instruction[] = [
    getApproveCheckedInstruction(
      {
        source: toAddress(account),
        mint: toAddress(mintAddress),
        delegate: toAddress(recipientDescriptor.walletAddress),
        owner: createNoopSigner(ownerAddress),
        amount,
        decimals,
      },
      { programAddress: getTokenAccountProgramId(tokenProgram) },
    ),
  ];

  return appendMaybePriorityFeeInstructions(api, instructions, ownerAddress, computeUnitMargin);
};

export const buildRevokeTransactionInstructions = async (
  api: ChainAPI,
  { account, owner, tokenProgram }: TokenCreateRevokeCommand,
  computeUnitMargin: number,
): Promise<Instruction[]> => {
  const ownerAddress = toAddress(owner);

  const instructions: Instruction[] = [
    getRevokeInstruction(
      { source: toAddress(account), owner: createNoopSigner(ownerAddress) },
      { programAddress: getTokenAccountProgramId(tokenProgram) },
    ),
  ];

  return appendMaybePriorityFeeInstructions(api, instructions, ownerAddress, computeUnitMargin);
};

// TODO update to a shared method with getMaybeTokenMint
export const getMaybeMintAccount = async (
  address: string,
  api: ChainAPI,
): Promise<MintAccountInfo | undefined | Error> => {
  const accInfo = await api.getAccountInfo(address);

  const mintAccount =
    accInfo !== null && "parsed" in accInfo.data ? tryParseAsMintAccount(accInfo.data) : undefined;

  return mintAccount;
};

export const getMaybeTokenAccount = async (
  address: string,
  api: ChainAPI,
): Promise<TokenAccountInfo | undefined | Error> => {
  const accInfo = await api.getAccountInfo(address);

  const tokenAccount =
    accInfo !== null && "parsed" in accInfo.data ? tryParseAsTokenAccount(accInfo.data) : undefined;

  return tokenAccount;
};

export async function getMaybeVoteAccount(
  address: string,
  api: ChainAPI,
): Promise<VoteAccountInfo | undefined | Error> {
  const accInfo = await api.getAccountInfo(address);
  const voteAccount =
    accInfo !== null && "parsed" in accInfo.data ? tryParseAsVoteAccount(accInfo.data) : undefined;

  return voteAccount;
}

export const getMaybeTokenMint = async (
  address: string,
  api: ChainAPI,
): Promise<ParsedOnChainMintWithInfo | undefined | Error> => {
  const accInfo = await api.getAccountInfo(address);

  if (!accInfo || !("parsed" in accInfo.data)) return undefined;

  const mintOrError = tryParseAsMintAccount(accInfo.data);

  if (!mintOrError || mintOrError instanceof Error) return mintOrError;

  return {
    info: mintOrError,
    onChainAcc: accInfo as ParsedOnChainMintWithInfo["onChainAcc"],
  };
};

export function getStakeAccountMinimumBalanceForRentExemption(api: ChainAPI) {
  return api.getMinimumBalanceForRentExemption(STAKE_ACCOUNT_SPACE);
}

export function getStakeMinimumDelegation(api: ChainAPI) {
  return api.getStakeMinimumDelegation();
}

// for tokens2022 with interest bearing extension
export async function getTokenAccruedInterestDelta(
  api: ChainAPI,
  amount: BigNumber,
  magnitude: number,
  mint: string,
  payerAddress: string,
) {
  const transaction = compileUnsignedTransaction({
    payer: payerAddress,
    blockhash: SYSTEM_PROGRAM_ADDRESS,
    instructions: [
      getAmountToUiAmountInstruction({ mint: toAddress(mint), amount: amount.toNumber() }),
    ],
  });
  const { returnData } = (
    await api.simulateTransaction(serializeTransaction(transaction), {
      sigVerify: false,
      replaceRecentBlockhash: true,
    })
  ).value;

  if (!returnData?.data) return null;

  const accruedAmount = BigNumber(
    Buffer.from(returnData.data[0], returnData.data[1]).toString("utf-8"),
  ).multipliedBy(BigNumber(10).pow(magnitude));
  return accruedAmount.minus(amount).abs().decimalPlaces(0, 1);
}

export async function getStakeAccountAddressWithSeed({
  fromAddress,
  seed,
}: {
  fromAddress: string;
  seed: string;
}) {
  return createAddressWithSeed({
    baseAddress: toAddress(fromAddress),
    seed,
    programAddress: STAKE_PROGRAM_ADDRESS,
  });
}

export async function getPriorityFee(api: ChainAPI, accounts: string[]): Promise<number> {
  const recentFees = await api.getRecentPrioritizationFees(uniq(accounts));
  const configuredFloor = api.config.minPriorityFee ?? 0;
  const floor =
    Number.isFinite(configuredFloor) && configuredFloor > 0
      ? configuredFloor
      : DEFAULT_MIN_PRIORITY_FEE;
  // setComputeUnitPrice encodes a u64 through BigInt, which throws on the .5 an even-count
  // median can produce.
  return Math.ceil(Math.max(median(recentFees.map(item => item.prioritizationFee)), floor));
}

const NANO_S_MAX_INSTRUCTIONS = 4;

export async function appendMaybePriorityFeeInstructions(
  api: ChainAPI,
  ixs: Instruction[],
  payer: Address,
  computeUnitMargin: number,
): Promise<Instruction[]> {
  const instructions = [...ixs];
  const writableAccs = instructions.flatMap(ix =>
    (ix.accounts ?? []).filter(acc => isWritableRole(acc.role)).map(acc => acc.address),
  );
  // The Nano S app (app-solana's `nanos` branch) asks for blind signing over 4 instructions. When the
  // price and the limit don't both fit, the price stays and the runtime defaults the limit, which
  // costs more.
  const fitsComputeUnitLimit = instructions.length + 2 <= NANO_S_MAX_INSTRUCTIONS;
  const [priorityFeeIx, computeUnitsIx] = await Promise.all([
    buildMaybePriorityFeeInstruction(api, writableAccs),
    fitsComputeUnitLimit
      ? buildComputeUnitInstruction(api, instructions, payer, computeUnitMargin)
      : null,
  ]);

  instructions.unshift(priorityFeeIx);
  if (computeUnitsIx) instructions.unshift(computeUnitsIx);
  return instructions;
}

// The name predates the floor: the price is always set now. Kept because it is exported.
export async function buildMaybePriorityFeeInstruction(
  api: ChainAPI,
  accounts: string[],
): Promise<Instruction> {
  const priorityFee = await getPriorityFee(api, accounts);

  return getSetComputeUnitPriceInstruction({ microLamports: priorityFee });
}
export async function buildComputeUnitInstruction(
  api: ChainAPI,
  ixs: Instruction[],
  payer: Address,
  computeUnitMargin: number,
): Promise<Instruction | null> {
  const computeUnits = await api.getSimulationComputeUnits(ixs, payer);
  // extra CPU on top of the simulation to make sure it will work
  return computeUnits
    ? getSetComputeUnitLimitInstruction({
        units: computeUnits * computeUnitMargin + computeUnits,
      })
    : null;
}

export function buildCreateAssociatedTokenAccountInstruction(
  api: ChainAPI,
  { mint, owner, associatedTokenAccountAddress, tokenProgram }: TokenCreateATACommand,
  computeUnitMargin: number,
): Promise<Instruction[]> {
  const ownerAddress = toAddress(owner);

  const instructions: Instruction[] = [
    // The address was derived with this program, so the ATA program would reject a PDA mismatch.
    buildCreateAssociatedTokenInstruction({
      payer: ownerAddress,
      associatedTokenAccount: toAddress(associatedTokenAccountAddress),
      owner: ownerAddress,
      mint: toAddress(mint),
      tokenProgram: getTokenAccountProgramId(tokenProgram),
    }),
  ];

  return appendMaybePriorityFeeInstructions(api, instructions, ownerAddress, computeUnitMargin);
}

export async function buildStakeDelegateInstructions(
  api: ChainAPI,
  { authorizedAccAddr, stakeAccAddr, voteAccAddr }: StakeDelegateCommand,
  computeUnitMargin: number,
): Promise<Instruction[]> {
  const withdrawAuthority = toAddress(authorizedAccAddr);

  return appendMaybePriorityFeeInstructions(
    api,
    [
      buildStakeDelegateInstruction(
        toAddress(stakeAccAddr),
        toAddress(voteAccAddr),
        withdrawAuthority,
      ),
    ],
    withdrawAuthority,
    computeUnitMargin,
  );
}

export async function buildStakeUndelegateInstructions(
  api: ChainAPI,
  { authorizedAccAddr, stakeAccAddr }: StakeUndelegateCommand,
  computeUnitMargin: number,
): Promise<Instruction[]> {
  const withdrawAuthority = toAddress(authorizedAccAddr);

  return appendMaybePriorityFeeInstructions(
    api,
    [
      buildStakeInstruction(
        [
          writable(toAddress(stakeAccAddr)),
          readonly(SYSVAR_CLOCK_ADDRESS),
          readonlySigner(withdrawAuthority),
        ],
        Uint8Array.from(getDeactivateInstructionDataEncoder().encode({})),
      ),
    ],
    withdrawAuthority,
    computeUnitMargin,
  );
}

export async function buildStakeWithdrawInstructions(
  api: ChainAPI,
  { authorizedAccAddr, stakeAccAddr, amount, toAccAddr }: StakeWithdrawCommand,
  computeUnitMargin: number,
): Promise<Instruction[]> {
  const withdrawAuthority = toAddress(authorizedAccAddr);

  return appendMaybePriorityFeeInstructions(
    api,
    [
      buildStakeInstruction(
        [
          writable(toAddress(stakeAccAddr)),
          writable(toAddress(toAccAddr)),
          readonly(SYSVAR_CLOCK_ADDRESS),
          readonly(SYSVAR_STAKE_HISTORY_ADDRESS),
          readonlySigner(withdrawAuthority),
        ],
        Uint8Array.from(getWithdrawInstructionDataEncoder().encode({ args: amount })),
      ),
    ],
    withdrawAuthority,
    computeUnitMargin,
  );
}

export async function buildStakeSplitInstructions(
  api: ChainAPI,
  { authorizedAccAddr, stakeAccAddr, seed, amount, splitStakeAccAddr }: StakeSplitCommand,
  computeUnitMargin: number,
): Promise<Instruction[]> {
  const base = toAddress(authorizedAccAddr);
  const splitStake = toAddress(splitStakeAccAddr);

  const instructions: Instruction[] = [
    getAllocateWithSeedInstruction({
      newAccount: splitStake,
      baseAccount: createNoopSigner(base),
      base,
      seed,
      space: STAKE_ACCOUNT_SPACE,
      programAddress: STAKE_PROGRAM_ADDRESS,
    }),
    getSplitInstruction({
      stake: toAddress(stakeAccAddr),
      splitStake,
      stakeAuthority: createNoopSigner(base),
      args: amount,
    }),
  ];
  return appendMaybePriorityFeeInstructions(api, instructions, base, computeUnitMargin);
}

export async function buildStakeCreateAccountInstructions(
  api: ChainAPI,
  {
    fromAccAddress,
    stakeAccAddress,
    seed,
    amount,
    stakeAccRentExemptAmount,
    delegate,
  }: StakeCreateAccountCommand,
  computeUnitMargin: number,
): Promise<Instruction[]> {
  const from = toAddress(fromAccAddress);
  const stake = toAddress(stakeAccAddress);

  const instructions: Instruction[] = [
    getCreateAccountWithSeedInstruction({
      payer: createNoopSigner(from),
      newAccount: stake,
      base: from,
      seed,
      amount: amount + stakeAccRentExemptAmount,
      space: STAKE_ACCOUNT_SPACE,
      programAddress: STAKE_PROGRAM_ADDRESS,
    }),
    buildStakeInstruction(
      [writable(stake), readonly(SYSVAR_RENT_ADDRESS)],
      Uint8Array.from(
        getInitializeInstructionDataEncoder().encode({
          arg0: { staker: from, withdrawer: from },
          arg1: { unixTimestamp: 0, epoch: 0, custodian: SYSTEM_PROGRAM_ADDRESS },
        }),
      ),
    ),
    buildStakeDelegateInstruction(stake, toAddress(delegate.voteAccAddress), from),
  ];
  return appendMaybePriorityFeeInstructions(api, instructions, from, computeUnitMargin);
}
