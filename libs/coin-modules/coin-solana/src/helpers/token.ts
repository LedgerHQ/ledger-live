import {
  ACCOUNT_SIZE,
  ExtensionType,
  getAccountLen,
  getAccountTypeOfMintType,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { TOKEN_2022_PROGRAM_ADDRESS, TOKEN_PROGRAM_ADDRESS } from "@solana-program/token-2022";
import { address as toAddress } from "@solana/kit";
import type { PublicKey } from "@solana/web3.js";
import BigNumber from "bignumber.js";
import { TransferFeeConfigExt } from "../network/chain/account/tokenExtensions";
import type { ParsedOnChainMintWithInfo } from "../network/chain/web3";
import { PARSED_PROGRAMS } from "../network/chain/program/constants";
import { findAssociatedTokenAddress, isOnCurve } from "./pda";
import { SolanaTokenAccountExtensions, SolanaTokenProgram, TransferFeeCalculated } from "../types";

export function hasProblematicExtension(extensions: SolanaTokenAccountExtensions) {
  return ["transferFee", "transferHook"].some(extension => extension in extensions);
}

export function tokenProgramOfMint(mint: ParsedOnChainMintWithInfo): SolanaTokenProgram {
  return mint.onChainAcc.data.program === PARSED_PROGRAMS.SPL_TOKEN_2022
    ? PARSED_PROGRAMS.SPL_TOKEN_2022
    : PARSED_PROGRAMS.SPL_TOKEN;
}

export function getTokenAccountProgramId(program: SolanaTokenProgram): PublicKey {
  return program === PARSED_PROGRAMS.SPL_TOKEN_2022 ? TOKEN_2022_PROGRAM_ID : TOKEN_PROGRAM_ID;
}

export function findAssociatedTokenAccountAddress({
  owner,
  mint,
  program,
}: {
  owner: string;
  mint: string;
  program: SolanaTokenProgram;
}): string {
  const ownerAddress = toAddress(owner);
  if (!isOnCurve(ownerAddress)) {
    throw new Error("Token owner is off curve");
  }
  return findAssociatedTokenAddress({
    owner: ownerAddress,
    mint: toAddress(mint),
    tokenProgram:
      program === PARSED_PROGRAMS.SPL_TOKEN_2022
        ? TOKEN_2022_PROGRAM_ADDRESS
        : TOKEN_PROGRAM_ADDRESS,
  });
}

export function isTokenProgram(program: string): boolean {
  return program === PARSED_PROGRAMS.SPL_TOKEN || program === PARSED_PROGRAMS.SPL_TOKEN_2022;
}

// Only mint extensions that add an account-side extension affect ATA size.
const PARSED_MINT_EXTENSION_TO_TYPE: Record<string, ExtensionType> = {
  transferFeeConfig: ExtensionType.TransferFeeConfig,
  confidentialTransferMint: ExtensionType.ConfidentialTransferMint,
  nonTransferable: ExtensionType.NonTransferable,
  transferHook: ExtensionType.TransferHook,
};

export function getAtaDataLengthForMint(mint: ParsedOnChainMintWithInfo): number {
  if (mint.onChainAcc.data.program !== PARSED_PROGRAMS.SPL_TOKEN_2022) {
    return ACCOUNT_SIZE;
  }

  // The SPL Associated Token Account program always initializes ImmutableOwner
  // on Token-2022 ATAs, so every Token-2022 ATA — even when the mint declares
  // no extensions — is larger than the classic 165-byte account.
  const accountExtensions: ExtensionType[] = [ExtensionType.ImmutableOwner];

  for (const ext of mint.info.extensions ?? []) {
    const mintExtensionType = PARSED_MINT_EXTENSION_TO_TYPE[ext.extension];
    if (mintExtensionType !== undefined) {
      accountExtensions.push(getAccountTypeOfMintType(mintExtensionType));
    }
  }

  return getAccountLen(accountExtensions);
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
