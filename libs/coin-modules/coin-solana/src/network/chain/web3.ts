import {
  getAmountToUiAmountInstruction,
  getApproveCheckedInstruction,
  getCreateAssociatedTokenInstruction,
  getMintDecoder,
  getRevokeInstruction,
  getTransferCheckedInstruction,
  getTransferCheckedWithFeeInstruction,
  resolveExtraAccountMetasForExecute,
} from "@solana-program/token-2022";
import {
  blockhash as toBlockhash,
  createNoopSigner,
  createSolanaRpc,
  unwrapOption,
} from "@solana/kit";
import {
  Connection,
  PublicKey,
  StakeProgram,
  SystemProgram,
  TransactionInstruction,
  ComputeBudgetProgram,
  AccountInfo,
  ParsedAccountData,
  VersionedTransaction,
  TransactionMessage,
  Transaction,
} from "@solana/web3.js";
import BigNumber from "bignumber.js";
import uniq from "lodash/uniq";
import { findAssociatedTokenAddress, getTokenAccountProgramId } from "../../helpers/token";
import { Awaited } from "../../logic";
import {
  SolanaTokenProgram,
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
import { ChainAPI } from ".";

const MEMO_PROGRAM_ID = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";

export type ParsedOnChainTokenAccount = Awaited<
  ReturnType<Connection["getParsedTokenAccountsByOwner"]>
>["value"][number];

type ParsedOnChainStakeAccount = Awaited<
  ReturnType<Connection["getParsedProgramAccounts"]>
>[number];

export type ParsedOnChainTokenAccountWithInfo = {
  onChainAcc: ParsedOnChainTokenAccount;
  info: TokenAccountInfo;
};

export type ParsedOnChainMintWithInfo = {
  onChainAcc: AccountInfo<ParsedAccountData>;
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

export const buildTransferInstructions = async (
  api: ChainAPI,
  { sender, recipient, amount, memo }: TransferCommand,
  computeUnitMargin: number,
): Promise<TransactionInstruction[]> => {
  const fromPublicKey = new PublicKey(sender);
  const toPublicKey = new PublicKey(recipient);

  const instructions: TransactionInstruction[] = [
    SystemProgram.transfer({
      fromPubkey: fromPublicKey,
      toPubkey: toPublicKey,
      lamports: amount,
    }),
  ];

  if (memo) {
    const memoIx = new TransactionInstruction({
      keys: [],
      programId: new PublicKey(MEMO_PROGRAM_ID),
      data: Buffer.from(memo),
    });
    instructions.push(memoIx);
  }

  return appendMaybePriorityFeeInstructions(api, instructions, fromPublicKey, computeUnitMargin);
};

const toTransactionInstructions = (
  ...instructions: Parameters<Transaction["add"]>
): TransactionInstruction[] => new Transaction().add(...instructions).instructions;

const signerOf = (pubkey: PublicKey) => createNoopSigner(pubkey.toBase58());

const SYSTEM_PROGRAM_ADDRESS = "11111111111111111111111111111111";

async function getTransferHookProgramAddress(api: ChainAPI, mint: PublicKey) {
  const mintAccount = await api.connection.getAccountInfo(mint, "confirmed");
  if (!mintAccount) return undefined;
  const extensions = unwrapOption(getMintDecoder().decode(mintAccount.data).extensions) ?? [];
  for (const extension of extensions) {
    if (extension.__kind === "TransferHook" && extension.programId !== SYSTEM_PROGRAM_ADDRESS) {
      return extension.programId;
    }
  }
  return undefined;
}

async function buildToken2022TransferInstructions(
  api: ChainAPI,
  transfer: {
    source: PublicKey;
    mint: PublicKey;
    destination: PublicKey;
    authority: PublicKey;
    amount: bigint;
    decimals: number;
    fee: bigint;
  },
): Promise<TransactionInstruction[]> {
  const { source, mint, destination, authority, amount, decimals, fee } = transfer;
  const transferIx = getTransferCheckedWithFeeInstruction({
    source: source.toBase58(),
    mint: mint.toBase58(),
    destination: destination.toBase58(),
    authority: signerOf(authority),
    amount,
    decimals,
    fee,
  });
  const hookProgramAddress = await getTransferHookProgramAddress(api, mint);
  if (!hookProgramAddress) return toTransactionInstructions(transferIx);

  const hookAccounts = await resolveExtraAccountMetasForExecute({
    rpc: createSolanaRpc(api.connection.rpcEndpoint),
    transferHookProgramAddress: hookProgramAddress,
    source: source.toBase58(),
    mint: mint.toBase58(),
    destination: destination.toBase58(),
    owner: authority.toBase58(),
    amount,
  });
  return toTransactionInstructions({
    ...transferIx,
    accounts: [...transferIx.accounts, ...hookAccounts],
  });
}

export const buildTokenTransferInstructions = async (
  api: ChainAPI,
  command: TokenTransferCommand,
  computeUnitMargin: number,
): Promise<TransactionInstruction[]> => {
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
  const ownerPubkey = new PublicKey(ownerAddress);

  const destinationPubkey = new PublicKey(recipientDescriptor.tokenAccAddress);

  const destinationOwnerPubkey = new PublicKey(recipientDescriptor.walletAddress);

  const instructions: TransactionInstruction[] = [];

  const mintPubkey = new PublicKey(mintAddress);

  const programId = getTokenAccountProgramId(tokenProgram);

  if (recipientDescriptor.shouldCreateAsAssociatedTokenAccount) {
    instructions.push(
      ...toTransactionInstructions(
        getCreateAssociatedTokenInstruction({
          payer: signerOf(ownerPubkey),
          ata: destinationPubkey.toBase58(),
          owner: destinationOwnerPubkey.toBase58(),
          mint: mintPubkey.toBase58(),
          tokenProgram: programId.toBase58(),
        }),
      ),
    );
  }

  const transferFeeCalculated = extensions?.transferFee;
  const transferIxs =
    tokenProgram === PARSED_PROGRAMS.SPL_TOKEN_2022
      ? await buildToken2022TransferInstructions(api, {
          source: new PublicKey(ownerAssociatedTokenAccountAddress),
          mint: mintPubkey,
          destination: destinationPubkey,
          authority: ownerPubkey,
          amount: BigInt(transferFeeCalculated?.transferAmountIncludingFee || amount),
          decimals: mintDecimals,
          fee: BigInt(transferFeeCalculated?.transferFee ?? 0),
        })
      : toTransactionInstructions(
          getTransferCheckedInstruction(
            {
              source: new PublicKey(ownerAssociatedTokenAccountAddress).toBase58(),
              mint: mintPubkey.toBase58(),
              destination: destinationPubkey.toBase58(),
              authority: signerOf(ownerPubkey),
              amount,
              decimals: mintDecimals,
            },
            { programAddress: programId.toBase58() },
          ),
        );

  instructions.push(...transferIxs);

  if (memo) {
    instructions.push(
      new TransactionInstruction({
        keys: [],
        programId: new PublicKey(MEMO_PROGRAM_ID),
        data: Buffer.from(memo),
      }),
    );
  }

  return appendMaybePriorityFeeInstructions(api, instructions, ownerPubkey, computeUnitMargin);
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
): Promise<TransactionInstruction[]> => {
  const instructions: TransactionInstruction[] = [];

  const programId = getTokenAccountProgramId(tokenProgram);

  const accountPubKey = new PublicKey(account);
  const destinationOwnerPubkey = new PublicKey(recipientDescriptor.walletAddress);
  const ownerPubKey = new PublicKey(owner);
  const mintPubkey = new PublicKey(mintAddress);

  instructions.push(
    ...toTransactionInstructions(
      getApproveCheckedInstruction(
        {
          source: accountPubKey.toBase58(),
          mint: mintPubkey.toBase58(),
          delegate: destinationOwnerPubkey.toBase58(),
          owner: signerOf(ownerPubKey),
          amount,
          decimals,
        },
        { programAddress: programId.toBase58() },
      ),
    ),
  );

  return appendMaybePriorityFeeInstructions(api, instructions, ownerPubKey, computeUnitMargin);
};

export const buildRevokeTransactionInstructions = async (
  api: ChainAPI,
  { account, owner, tokenProgram }: TokenCreateRevokeCommand,
  computeUnitMargin: number,
): Promise<TransactionInstruction[]> => {
  const instructions: TransactionInstruction[] = [];

  const programId = getTokenAccountProgramId(tokenProgram);

  const accountPubKey = new PublicKey(account);
  const ownerPubKey = new PublicKey(owner);

  instructions.push(
    ...toTransactionInstructions(
      getRevokeInstruction(
        { source: accountPubKey.toBase58(), owner: signerOf(ownerPubKey) },
        { programAddress: programId.toBase58() },
      ),
    ),
  );

  return appendMaybePriorityFeeInstructions(api, instructions, ownerPubKey, computeUnitMargin);
};

export async function findAssociatedTokenAccountPubkey(
  ownerAddress: string,
  mintAddress: string,
  tokenProgram: SolanaTokenProgram,
): Promise<PublicKey> {
  const ownerPubKey = new PublicKey(ownerAddress);
  const mintPubkey = new PublicKey(mintAddress);

  return findAssociatedTokenAddress(mintPubkey, ownerPubKey, tokenProgram);
}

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
  return api.getMinimumBalanceForRentExemption(StakeProgram.space);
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
  const transaction = new VersionedTransaction(
    new TransactionMessage({
      instructions: [
        ...toTransactionInstructions(
          getAmountToUiAmountInstruction({
            mint: new PublicKey(mint).toBase58(),
            amount: BigInt(amount.toFixed(0)),
          }),
        ),
      ],
      recentBlockhash: toBlockhash(PublicKey.default.toBase58()),
      payerKey: new PublicKey(payerAddress),
    }).compileToV0Message(),
  );
  const { returnData } = (
    await api.connection.simulateTransaction(transaction, {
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
}): Promise<string> {
  const pubkey = await PublicKey.createWithSeed(
    new PublicKey(fromAddress),
    seed,
    StakeProgram.programId,
  );

  return pubkey.toBase58();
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
  return Math.ceil(Math.max(median(recentFees.map(item => Number(item.prioritizationFee))), floor));
}

const NANO_S_MAX_INSTRUCTIONS = 4;

export async function appendMaybePriorityFeeInstructions(
  api: ChainAPI,
  ixs: TransactionInstruction[],
  payer: PublicKey,
  computeUnitMargin: number,
): Promise<TransactionInstruction[]> {
  const instructions = [...ixs];
  const writableAccs = instructions
    .map(ix => ix.keys.filter(acc => acc.isWritable).map(acc => acc.pubkey.toBase58()))
    .flat();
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
): Promise<TransactionInstruction> {
  const priorityFee = await getPriorityFee(api, accounts);

  return ComputeBudgetProgram.setComputeUnitPrice({
    microLamports: priorityFee,
  });
}
export async function buildComputeUnitInstruction(
  api: ChainAPI,
  ixs: TransactionInstruction[],
  payer: PublicKey,
  computeUnitMargin: number,
): Promise<TransactionInstruction | null> {
  const computeUnits = await api.getSimulationComputeUnits(ixs, payer);
  // extra CPU on top of the simulation to make sure it will work
  return computeUnits
    ? ComputeBudgetProgram.setComputeUnitLimit({
        units: computeUnits * computeUnitMargin + computeUnits,
      })
    : null;
}

export function buildCreateAssociatedTokenAccountInstruction(
  api: ChainAPI,
  { mint, owner, associatedTokenAccountAddress, tokenProgram }: TokenCreateATACommand,
  computeUnitMargin: number,
): Promise<TransactionInstruction[]> {
  const ownerPubKey = new PublicKey(owner);
  const mintPubkey = new PublicKey(mint);
  const associatedTokenAccPubkey = new PublicKey(associatedTokenAccountAddress);

  const instructions: TransactionInstruction[] = [
    // The address was derived with this program, so the ATA program would reject a PDA mismatch.
    ...toTransactionInstructions(
      getCreateAssociatedTokenInstruction({
        payer: signerOf(ownerPubKey),
        ata: associatedTokenAccPubkey.toBase58(),
        owner: ownerPubKey.toBase58(),
        mint: mintPubkey.toBase58(),
        tokenProgram: getTokenAccountProgramId(tokenProgram).toBase58(),
      }),
    ),
  ];

  return appendMaybePriorityFeeInstructions(api, instructions, ownerPubKey, computeUnitMargin);
}

export async function buildStakeDelegateInstructions(
  api: ChainAPI,
  { authorizedAccAddr, stakeAccAddr, voteAccAddr }: StakeDelegateCommand,
  computeUnitMargin: number,
): Promise<TransactionInstruction[]> {
  const withdrawAuthority = new PublicKey(authorizedAccAddr);
  const stakeAcc = new PublicKey(stakeAccAddr);
  const voteAcc = new PublicKey(voteAccAddr);
  const tx = StakeProgram.delegate({
    authorizedPubkey: withdrawAuthority,
    stakePubkey: stakeAcc,
    votePubkey: voteAcc,
  });

  return appendMaybePriorityFeeInstructions(
    api,
    tx.instructions,
    withdrawAuthority,
    computeUnitMargin,
  );
}

export async function buildStakeUndelegateInstructions(
  api: ChainAPI,
  { authorizedAccAddr, stakeAccAddr }: StakeUndelegateCommand,
  computeUnitMargin: number,
): Promise<TransactionInstruction[]> {
  const withdrawAuthority = new PublicKey(authorizedAccAddr);
  const stakeAcc = new PublicKey(stakeAccAddr);
  const tx = StakeProgram.deactivate({
    authorizedPubkey: withdrawAuthority,
    stakePubkey: stakeAcc,
  });

  return appendMaybePriorityFeeInstructions(
    api,
    tx.instructions,
    withdrawAuthority,
    computeUnitMargin,
  );
}

export async function buildStakeWithdrawInstructions(
  api: ChainAPI,
  { authorizedAccAddr, stakeAccAddr, amount, toAccAddr }: StakeWithdrawCommand,
  computeUnitMargin: number,
): Promise<TransactionInstruction[]> {
  const withdrawAuthority = new PublicKey(authorizedAccAddr);
  const stakeAcc = new PublicKey(stakeAccAddr);
  const recipient = new PublicKey(toAccAddr);
  const tx = StakeProgram.withdraw({
    authorizedPubkey: withdrawAuthority,
    stakePubkey: stakeAcc,
    lamports: amount,
    toPubkey: recipient,
  });

  return appendMaybePriorityFeeInstructions(
    api,
    tx.instructions,
    withdrawAuthority,
    computeUnitMargin,
  );
}

export async function buildStakeSplitInstructions(
  api: ChainAPI,
  { authorizedAccAddr, stakeAccAddr, seed, amount, splitStakeAccAddr }: StakeSplitCommand,
  computeUnitMargin: number,
): Promise<TransactionInstruction[]> {
  const basePk = new PublicKey(authorizedAccAddr);
  const stakePk = new PublicKey(stakeAccAddr);
  const splitStakePk = new PublicKey(splitStakeAccAddr);
  const splitIx = StakeProgram.splitWithSeed({
    authorizedPubkey: basePk,
    lamports: amount,
    stakePubkey: stakePk,
    splitStakePubkey: splitStakePk,
    basePubkey: basePk,
    seed,
  });
  return appendMaybePriorityFeeInstructions(api, splitIx.instructions, basePk, computeUnitMargin);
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
): Promise<TransactionInstruction[]> {
  const fromPubkey = new PublicKey(fromAccAddress);
  const stakePubkey = new PublicKey(stakeAccAddress);

  const tx = StakeProgram.createAccountWithSeed({
    fromPubkey,
    stakePubkey,
    basePubkey: fromPubkey,
    seed,
    lamports: amount + stakeAccRentExemptAmount,
    authorized: {
      staker: fromPubkey,
      withdrawer: fromPubkey,
    },
  });

  tx.add(
    StakeProgram.delegate({
      authorizedPubkey: fromPubkey,
      stakePubkey,
      votePubkey: new PublicKey(delegate.voteAccAddress),
    }),
  );
  return appendMaybePriorityFeeInstructions(api, tx.instructions, fromPubkey, computeUnitMargin);
}
