import { AccountLike } from "@ledgerhq/types-live";
import {
  extension,
  findAssociatedTokenPda,
  getTokenSize,
  TOKEN_2022_PROGRAM_ADDRESS,
  TOKEN_PROGRAM_ADDRESS,
  type ExtensionArgs,
} from "@solana-program/token-2022";
import { PublicKey } from "@solana/web3.js";
import BigNumber from "bignumber.js";
import { TransferFeeConfigExt } from "../network/chain/account/tokenExtensions";
import type { ParsedOnChainMintWithInfo } from "../network/chain/web3";
import { PARSED_PROGRAMS } from "../network/chain/program/constants";
import {
  SolanaTokenAccount,
  SolanaTokenAccountExtensions,
  SolanaTokenProgram,
  TransferFeeCalculated,
} from "../types";

export function isTokenAccountFrozen(account: AccountLike): boolean {
  return account.type === "TokenAccount" && (account as SolanaTokenAccount)?.state === "frozen";
}

export function getTokenExtensions(account: AccountLike) {
  return account.type === "TokenAccount" ? (account as SolanaTokenAccount)?.extensions : undefined;
}

export function hasProblematicExtension(extensions: SolanaTokenAccountExtensions) {
  return ["transferFee", "transferHook"].some(extension => extension in extensions);
}

export function tokenProgramOfMint(mint: ParsedOnChainMintWithInfo): SolanaTokenProgram {
  return mint.onChainAcc.data.program === PARSED_PROGRAMS.SPL_TOKEN_2022
    ? PARSED_PROGRAMS.SPL_TOKEN_2022
    : PARSED_PROGRAMS.SPL_TOKEN;
}

export const TOKEN_PROGRAM_ID = new PublicKey(TOKEN_PROGRAM_ADDRESS);
export const TOKEN_2022_PROGRAM_ID = new PublicKey(TOKEN_2022_PROGRAM_ADDRESS);

export function getTokenAccountProgramId(program: SolanaTokenProgram): PublicKey {
  return program === PARSED_PROGRAMS.SPL_TOKEN_2022 ? TOKEN_2022_PROGRAM_ID : TOKEN_PROGRAM_ID;
}

export async function findAssociatedTokenAddress(
  mint: PublicKey,
  owner: PublicKey,
  program: SolanaTokenProgram,
): Promise<PublicKey> {
  const [address] = await findAssociatedTokenPda({
    mint: mint.toBase58(),
    owner: owner.toBase58(),
    tokenProgram: getTokenAccountProgramId(program).toBase58(),
  });
  return new PublicKey(address);
}

export function isTokenProgram(program: string): boolean {
  return program === PARSED_PROGRAMS.SPL_TOKEN || program === PARSED_PROGRAMS.SPL_TOKEN_2022;
}

export const ACCOUNT_SIZE = getTokenSize();

const ZERO_CIPHERTEXT = new Uint8Array(64);
const ZERO_DECRYPTABLE_BALANCE = new Uint8Array(36);

// The token account extension each mint extension adds to every token account.
const ACCOUNT_EXTENSION_BY_MINT_EXTENSION: Record<string, ExtensionArgs> = {
  transferFeeConfig: extension("TransferFeeAmount", { withheldAmount: 0n }),
  confidentialTransferMint: extension("ConfidentialTransferAccount", {
    approved: false,
    elgamalPubkey: PublicKey.default.toBase58(),
    pendingBalanceLow: ZERO_CIPHERTEXT,
    pendingBalanceHigh: ZERO_CIPHERTEXT,
    availableBalance: ZERO_CIPHERTEXT,
    decryptableAvailableBalance: ZERO_DECRYPTABLE_BALANCE,
    allowConfidentialCredits: false,
    allowNonConfidentialCredits: false,
    pendingBalanceCreditCounter: 0n,
    maximumPendingBalanceCreditCounter: 0n,
    expectedPendingBalanceCreditCounter: 0n,
    actualPendingBalanceCreditCounter: 0n,
  }),
  nonTransferable: extension("NonTransferableAccount", {}),
  transferHook: extension("TransferHookAccount", { transferring: false }),
};

// A Token-2022 account of exactly this length would be read as a multisig, so the SPL
// Token-2022 program pads it by one extension type (spl-token getAccountLen).
const MULTISIG_SIZE = 355;
const EXTENSION_TYPE_SIZE = 2;

export function getAtaDataLengthForMint(mint: ParsedOnChainMintWithInfo): number {
  if (mint.onChainAcc.data.program !== PARSED_PROGRAMS.SPL_TOKEN_2022) {
    return ACCOUNT_SIZE;
  }

  // The Associated Token Account program always initializes ImmutableOwner on Token-2022 ATAs.
  const accountExtensions: ExtensionArgs[] = [extension("ImmutableOwner", {})];
  for (const { extension } of mint.info.extensions ?? []) {
    const accountExtension = ACCOUNT_EXTENSION_BY_MINT_EXTENSION[extension];
    if (accountExtension !== undefined) {
      accountExtensions.push(accountExtension);
    }
  }

  const length = getTokenSize(accountExtensions);
  return length === MULTISIG_SIZE ? length + EXTENSION_TYPE_SIZE : length;
}

export function bpsToPercent(bps: number): number {
  return BigNumber(bps).div(100).toNumber();
}

// https://spl.solana.com/token-2022/extensions#transfer-fees
export function calculateToken2022TransferFees({
  transferAmount,
  transferFeeConfigState,
  currentEpoch,
}: {
  transferAmount: number;
  transferFeeConfigState: Pick<
    TransferFeeConfigExt["state"],
    "newerTransferFee" | "olderTransferFee"
  >;
  currentEpoch: number;
}): TransferFeeCalculated {
  const { newerTransferFee, olderTransferFee } = transferFeeConfigState;
  const transferFeeConfig =
    currentEpoch >= newerTransferFee.epoch ? newerTransferFee : olderTransferFee;

  const { maximumFee, transferFeeBasisPoints } = transferFeeConfig;
  const feePercent = BigNumber(bpsToPercent(transferFeeBasisPoints));
  let transferAmountIncludingFee = BigNumber(transferAmount)
    .div(BigNumber(1).minus(feePercent.div(100)))
    .decimalPlaces(0, BigNumber.ROUND_UP)
    .toNumber();
  let transferFee = transferAmountIncludingFee - transferAmount;

  if (transferFee > maximumFee) {
    transferFee = maximumFee;
    transferAmountIncludingFee = transferAmount + maximumFee;
  }

  return {
    feePercent: feePercent.toNumber(),
    maxTransferFee: maximumFee,
    transferFee,
    feeBps: transferFeeBasisPoints,
    transferAmountIncludingFee,
    transferAmountExcludingFee: BigNumber(transferAmount)
      .minus(transferFee)
      .decimalPlaces(0, BigNumber.ROUND_UP)
      .toNumber(),
  };
}

export function computeTransferFeeFromTotal(
  totalAmount: BigNumber.Value,
  config: Pick<TransferFeeConfigExt["state"], "newerTransferFee" | "olderTransferFee">,
  currentEpoch: number,
): TransferFeeCalculated {
  const { newerTransferFee, olderTransferFee } = config;
  const feeConfig = currentEpoch >= newerTransferFee.epoch ? newerTransferFee : olderTransferFee;
  const { maximumFee, transferFeeBasisPoints } = feeConfig;
  const feePercent = bpsToPercent(transferFeeBasisPoints);

  const totalBn = BigNumber(totalAmount);
  const maxFeeBn = BigNumber(maximumFee);
  let transferFeeBn = totalBn
    .times(transferFeeBasisPoints)
    .div(10000)
    .decimalPlaces(0, BigNumber.ROUND_CEIL);
  if (transferFeeBn.gt(maxFeeBn)) {
    transferFeeBn = maxFeeBn;
  }

  return {
    feePercent,
    maxTransferFee: maximumFee,
    transferFee: transferFeeBn.toNumber(),
    feeBps: transferFeeBasisPoints,
    transferAmountIncludingFee: totalBn.toNumber(),
    transferAmountExcludingFee: totalBn.minus(transferFeeBn).toNumber(),
  };
}

/** A send-all amount is the total leaving the account; any other is what the recipient gets. */
export function transferFeeForIntent(
  amount: bigint,
  useAllAmount: boolean | undefined,
  transferFeeConfigState: Pick<
    TransferFeeConfigExt["state"],
    "newerTransferFee" | "olderTransferFee"
  >,
  currentEpoch: number,
): TransferFeeCalculated {
  return useAllAmount
    ? computeTransferFeeFromTotal(amount.toString(), transferFeeConfigState, currentEpoch)
    : calculateToken2022TransferFees({
        transferAmount: Number(amount),
        transferFeeConfigState,
        currentEpoch,
      });
}
