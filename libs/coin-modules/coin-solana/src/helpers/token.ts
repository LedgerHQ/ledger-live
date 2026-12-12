import { TOKEN_2022_PROGRAM_ADDRESS, TOKEN_PROGRAM_ADDRESS } from "@solana-program/token-2022";
import { type Address, address as toAddress } from "@solana/kit";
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

export function getTokenAccountProgramId(program: SolanaTokenProgram): Address {
  return program === PARSED_PROGRAMS.SPL_TOKEN_2022
    ? TOKEN_2022_PROGRAM_ADDRESS
    : TOKEN_PROGRAM_ADDRESS;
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

const TOKEN_ACCOUNT_SIZE = 165;
const ACCOUNT_TYPE_SIZE = 1;
const EXTENSION_HEADER_SIZE = 4;
const IMMUTABLE_OWNER_SIZE = 0;
const TRANSFER_FEE_AMOUNT_SIZE = 8;
const CONFIDENTIAL_TRANSFER_ACCOUNT_SIZE = 295;
const NON_TRANSFERABLE_ACCOUNT_SIZE = 0;
const TRANSFER_HOOK_ACCOUNT_SIZE = 1;

const ACCOUNT_EXTENSION_SIZE_BY_MINT_EXTENSION: Record<string, number> = {
  transferFeeConfig: TRANSFER_FEE_AMOUNT_SIZE,
  confidentialTransferMint: CONFIDENTIAL_TRANSFER_ACCOUNT_SIZE,
  nonTransferable: NON_TRANSFERABLE_ACCOUNT_SIZE,
  transferHook: TRANSFER_HOOK_ACCOUNT_SIZE,
};

export function getAtaDataLengthForMint(mint: ParsedOnChainMintWithInfo): number {
  if (mint.onChainAcc.data.program !== PARSED_PROGRAMS.SPL_TOKEN_2022) {
    return TOKEN_ACCOUNT_SIZE;
  }

  // The SPL Associated Token Account program always initializes ImmutableOwner
  // on Token-2022 ATAs, so every Token-2022 ATA — even when the mint declares
  // no extensions — is larger than the classic 165-byte account.
  const accountExtensionSizes = [
    IMMUTABLE_OWNER_SIZE,
    ...(mint.info.extensions ?? []).flatMap(({ extension }) => {
      const size = ACCOUNT_EXTENSION_SIZE_BY_MINT_EXTENSION[extension];
      return size === undefined ? [] : [size];
    }),
  ];

  return accountExtensionSizes.reduce(
    (length, size) => length + EXTENSION_HEADER_SIZE + size,
    TOKEN_ACCOUNT_SIZE + ACCOUNT_TYPE_SIZE,
  );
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
