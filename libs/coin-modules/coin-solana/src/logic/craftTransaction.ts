import type {
  CraftedTransaction,
  FeeEstimation,
  MemoNotSupported,
  StakingTransactionIntent,
  StringMemo,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import { isSendTransactionIntent } from "@ledgerhq/coin-module-framework/utils";
import { trace } from "@ledgerhq/logs";
import {
  PublicKey,
  VersionedTransaction,
  TransactionInstruction,
  TransactionMessage,
  BlockhashWithExpiryBlockHeight,
} from "@solana/web3.js";
import { transferFeeForIntent, tokenProgramOfMint } from "../helpers/token";
import { isValidBase58Address } from "../logic";
import { SolanaTokenAccountHoldsAnotherToken } from "../errors";
import type { SolanaCoinConfig } from "../config";
import type { ChainAPI } from "../network";
import type { TransferFeeConfigExt } from "../network/chain/account/tokenExtensions";
import { PARSED_PROGRAMS } from "../network/chain/program/constants";
import {
  buildTransferInstructions,
  buildTokenTransferInstructions,
  buildCreateAssociatedTokenAccountInstruction,
  buildApproveTransactionInstructions,
  buildRevokeTransactionInstructions,
  buildStakeCreateAccountInstructions,
  buildStakeDelegateInstructions,
  buildStakeUndelegateInstructions,
  buildStakeWithdrawInstructions,
  buildStakeSplitInstructions,
  findAssociatedTokenAccountPubkey,
  getMaybeTokenAccount,
  getMaybeTokenMint,
  getStakeAccountAddressWithSeed,
  getStakeAccountMinimumBalanceForRentExemption,
} from "../network/chain/web3";
import { UserInputType } from "../signer";
import { withdrawableFromStake } from "../logic";
import { getStakeAccounts } from "../network/chain/stake-activation/rpc";
import { createStakeAccountSeed } from "../stakeAccountSeed";
import type {
  Command,
  StakeCreateAccountCommand,
  StakeDelegateCommand,
  StakeUndelegateCommand,
  StakeSplitCommand,
  StakeWithdrawCommand,
  TokenTransferCommand,
  TransferCommand,
  Transaction,
  SolanaTokenProgram,
  SolanaTransactionIntentData,
} from "../types";
import {
  assertUnreachable,
  DUMMY_SIGNATURE,
  feesOf,
  isRequiredSigner,
  refreshesBlockhash,
} from "../utils";

// ---------------------------------------------------------------------------
// Coin Module API: craft a transaction from a TransactionIntent
// ---------------------------------------------------------------------------

export async function craftTransaction(
  api: ChainAPI,
  config: SolanaCoinConfig,
  intent:
    | TransactionIntent<StringMemo | MemoNotSupported, SolanaTransactionIntentData>
    | StakingTransactionIntent<StringMemo | MemoNotSupported, SolanaTransactionIntentData>,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  if (!isValidBase58Address(intent.sender)) {
    throw new Error("Invalid sender address");
  }

  if ("data" in intent && intent.data.type === "buffer") {
    return craftPrebuiltTransaction(api, config, intent.data.value, intent.sender, customFees);
  }

  if (intent.type === "stake.withdraw") {
    return craftWithdrawTransaction(api, config, intent as StakingTransactionIntent, customFees);
  }

  if (intent.type === "stake.createAccount") {
    return craftCreateStakeAccountFromIntent(
      api,
      config,
      intent as StakingTransactionIntent,
      customFees,
    );
  }

  if (intent.type === "stake.delegate") {
    return craftDelegateFromIntent(
      api,
      config,
      intent as StakingTransactionIntent<StringMemo | MemoNotSupported>,
      customFees,
    );
  }

  if (intent.type === "stake.undelegate") {
    return craftUndelegateFromIntent(api, config, intent as StakingTransactionIntent, customFees);
  }

  if (intent.type === "stake.split") {
    return craftSplitStakeFromIntent(
      api,
      config,
      intent as StakingTransactionIntent<StringMemo | MemoNotSupported>,
      customFees,
    );
  }

  if (
    intent.type === "token.createATA" ||
    intent.type === "token.approve" ||
    intent.type === "token.revoke"
  ) {
    return craftTokenAuthorityFromIntent(api, config, intent, customFees);
  }

  return craftSendTransactionFromIntent(api, config, intent, customFees);
}

async function craftPrebuiltTransaction(
  api: ChainAPI,
  config: SolanaCoinConfig,
  raw: Buffer,
  sender: string,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  let transaction: VersionedTransaction;
  try {
    transaction = VersionedTransaction.deserialize(raw);
  } catch {
    throw new Error("Invalid or unsupported raw transaction");
  }

  if (!isRequiredSigner(transaction.message, sender)) {
    throw new Error("Sender is not a signer of the transaction");
  }

  // Only a blockhash crafting puts in has a known expiry. A kept one (the transaction is already
  // signed, or a co-signer still signs these bytes) has its own, which crafting does not know.
  const fresh = refreshesBlockhash(transaction) ? await api.getLatestBlockhash() : undefined;
  if (fresh) {
    transaction.message.recentBlockhash = fresh.blockhash;
  }

  const fee = customFees
    ? customFees.value
    : ((await api.getFeeForMessage(transaction.message)) ?? BigInt(feesOf(config).defaultTxFee));

  return {
    transaction: Buffer.from(transaction.serialize()).toString("base64"),
    details: {
      recentBlockhash: transaction.message.recentBlockhash,
      ...(fresh && { lastValidBlockHeight: Number(fresh.lastValidBlockHeight) }),
      estimatedFee: fee.toString(),
    },
  };
}

async function liveWithdrawable(
  api: ChainAPI,
  intent: StakingTransactionIntent,
): Promise<number | undefined> {
  const stakeAccounts = await getStakeAccounts(api, intent.sender);
  const stakeAccount = stakeAccounts.find(
    ({ account }) => account.onChainAcc.pubkey.toBase58() === intent.recipient,
  );
  if (!stakeAccount) return undefined;

  const { account, activation } = stakeAccount;
  return Math.max(
    0,
    withdrawableFromStake({
      stakeAccBalance: Number(account.onChainAcc.account.lamports),
      activation,
      rentExemptReserve: account.info.meta.rentExemptReserve.toNumber(),
    }),
  );
}

async function craftWithdrawTransaction(
  api: ChainAPI,
  config: SolanaCoinConfig,
  intent: StakingTransactionIntent,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const withdrawable = await liveWithdrawable(api, intent);
  if (withdrawable === undefined) {
    // No amount would succeed, so signing the stale one only defers the failure to the chain.
    throw new Error(`No stake account ${intent.recipient} to withdraw from`);
  }
  if (withdrawable <= 0) {
    throw new Error(`Stake account ${intent.recipient} has nothing to withdraw`);
  }
  const command: StakeWithdrawCommand = {
    kind: "stake.withdraw",
    authorizedAccAddr: intent.sender,
    stakeAccAddr: intent.recipient,
    toAccAddr: intent.sender,
    amount: withdrawable,
  };
  const instructions = await buildInstructionsForCommand(api, config, command);
  const recentBlockhash = await api.getLatestBlockhash();

  const message = new TransactionMessage({
    payerKey: new PublicKey(intent.sender),
    recentBlockhash: recentBlockhash.blockhash,
    instructions,
  });

  const transaction = new VersionedTransaction(message.compileToLegacyMessage());

  let fee: bigint;
  if (customFees) {
    fee = customFees.value;
  } else {
    const feeForMsg = await api.getFeeForMessage(transaction.message);
    fee = feeForMsg ?? BigInt(feesOf(config).defaultTxFee);
  }

  return {
    transaction: Buffer.from(transaction.serialize()).toString("base64"),
    details: {
      recentBlockhash: recentBlockhash.blockhash,
      lastValidBlockHeight: Number(recentBlockhash.lastValidBlockHeight),
      estimatedFee: fee.toString(),
    },
  };
}

async function craftCreateStakeAccountFromIntent(
  api: ChainAPI,
  config: SolanaCoinConfig,
  intent: StakingTransactionIntent,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const seed = stakeAccountSeedOfIntent(intent) ?? createStakeAccountSeed();
  const stakeAccAddress = await getStakeAccountAddressWithSeed({
    fromAddress: intent.sender,
    seed,
  });
  const stakeAccRentExemptAmount = await getStakeAccountMinimumBalanceForRentExemption(api);
  const lamportsToSend = intent.useAllAmount
    ? intent.amount
    : intent.amount + stakeAccRentExemptAmount;
  if (lamportsToSend > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Amount exceeds safe integer range");
  }
  const delegationAmount = intent.useAllAmount
    ? Math.max(0, Number(intent.amount - stakeAccRentExemptAmount))
    : Number(intent.amount);
  const command: StakeCreateAccountCommand = {
    kind: "stake.createAccount",
    fromAccAddress: intent.sender,
    stakeAccAddress,
    seed,
    amount: delegationAmount,
    stakeAccRentExemptAmount: Number(stakeAccRentExemptAmount),
    delegate: { voteAccAddress: intent.recipient },
  };
  return craftCommandToTransaction(api, config, command, intent.sender, customFees);
}

async function craftDelegateFromIntent(
  api: ChainAPI,
  config: SolanaCoinConfig,
  intent: StakingTransactionIntent<StringMemo | MemoNotSupported>,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const valAddress = "valAddress" in intent ? intent.valAddress : undefined;
  const memo = "memo" in intent ? intent.memo : undefined;
  const stakeAccAddr = memo?.type === "string" ? memo.value : undefined;
  if (!stakeAccAddr) {
    throw new Error("stake.delegate requires a stake account address (via the memo)");
  }
  const voteAccAddr = valAddress ?? intent.recipient;
  const command: StakeDelegateCommand = {
    kind: "stake.delegate",
    authorizedAccAddr: intent.sender,
    stakeAccAddr,
    voteAccAddr,
  };
  return craftCommandToTransaction(api, config, command, intent.sender, customFees);
}

async function craftUndelegateFromIntent(
  api: ChainAPI,
  config: SolanaCoinConfig,
  intent: StakingTransactionIntent,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const command: StakeUndelegateCommand = {
    kind: "stake.undelegate",
    authorizedAccAddr: intent.sender,
    stakeAccAddr: intent.recipient,
  };
  return craftCommandToTransaction(api, config, command, intent.sender, customFees);
}

async function craftSplitStakeFromIntent(
  api: ChainAPI,
  config: SolanaCoinConfig,
  intent: StakingTransactionIntent<StringMemo | MemoNotSupported>,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const memo = "memo" in intent ? intent.memo : undefined;
  const stakeAccAddr = memo?.type === "string" ? memo.value : intent.recipient;
  if (!stakeAccAddr) {
    throw new Error("stake.split requires a stake account address");
  }

  const seed = stakeAccountSeedOfIntent(intent) ?? createStakeAccountSeed();
  const command: StakeSplitCommand = {
    kind: "stake.split",
    authorizedAccAddr: intent.sender,
    stakeAccAddr,
    amount: Number(intent.amount),
    seed,
    splitStakeAccAddr: await getStakeAccountAddressWithSeed({ fromAddress: intent.sender, seed }),
  };
  return craftCommandToTransaction(api, config, command, intent.sender, customFees);
}

async function craftTokenAuthorityFromIntent(
  api: ChainAPI,
  config: SolanaCoinConfig,
  intent: TransactionIntent<StringMemo | MemoNotSupported>,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const mintAddress = getTokenMintAddress(intent);
  if (!mintAddress) {
    throw new Error(`${intent.type} requires a token asset`);
  }
  // A high-supply token can exceed this, and `Number` would round the allowance silently.
  if (intent.type === "token.approve" && intent.amount > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Amount exceeds safe integer range");
  }

  const mint = await getMaybeTokenMint(mintAddress, api);
  if (!mint || mint instanceof Error) {
    throw new Error(`Cannot resolve mint account for ${mintAddress}`);
  }
  const tokenProgram = tokenProgramOfMint(mint);

  const ownerAta = (
    await findAssociatedTokenAccountPubkey(intent.sender, mintAddress, tokenProgram)
  ).toBase58();

  const command: Command =
    intent.type === "token.createATA"
      ? {
          kind: "token.createATA",
          owner: intent.sender,
          mint: mintAddress,
          associatedTokenAccountAddress: ownerAta,
          tokenProgram,
        }
      : intent.type === "token.revoke"
        ? { kind: "token.revoke", account: ownerAta, owner: intent.sender, tokenProgram }
        : {
            kind: "token.approve",
            account: ownerAta,
            mintAddress,
            recipientDescriptor: await resolveRecipientDescriptor(
              api,
              intent.recipient,
              mintAddress,
              tokenProgram,
            ),
            owner: intent.sender,
            amount: Number(intent.amount),
            decimals: mint.info.decimals,
            tokenProgram,
          };

  return craftCommandToTransaction(api, config, command, intent.sender, customFees);
}

async function craftSendTransactionFromIntent(
  api: ChainAPI,
  config: SolanaCoinConfig,
  intent: TransactionIntent<StringMemo | MemoNotSupported>,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  if (!isSendTransactionIntent(intent)) {
    throw new Error(`Unsupported intent type: ${intent.intentType}`);
  }
  if (!isValidBase58Address(intent.recipient)) {
    throw new Error("Invalid recipient address");
  }
  if (intent.amount > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Amount exceeds safe integer range");
  }

  const recentBlockhash = await api.getLatestBlockhash();
  const memoValue = "memo" in intent ? (intent.memo as StringMemo).value : undefined;
  const command = await resolveCommandFromIntent(api, intent, memoValue);
  const instructions = await buildInstructionsForCommand(api, config, command);

  const message = new TransactionMessage({
    payerKey: new PublicKey(intent.sender),
    recentBlockhash: recentBlockhash.blockhash,
    instructions,
  });
  const transaction = new VersionedTransaction(message.compileToLegacyMessage());

  let fee: bigint;
  if (customFees) {
    fee = customFees.value;
  } else {
    const feeForMsg = await api.getFeeForMessage(transaction.message);
    fee = feeForMsg ?? BigInt(feesOf(config).defaultTxFee);
  }

  return {
    transaction: Buffer.from(transaction.serialize()).toString("base64"),
    details: {
      recentBlockhash: recentBlockhash.blockhash,
      lastValidBlockHeight: Number(recentBlockhash.lastValidBlockHeight),
      estimatedFee: fee.toString(),
    },
  };
}

async function craftCommandToTransaction(
  api: ChainAPI,
  config: SolanaCoinConfig,
  command: Command,
  payerKey: string,
  customFees?: FeeEstimation,
): Promise<CraftedTransaction> {
  const instructions = await buildInstructionsForCommand(api, config, command);
  const recentBlockhash = await api.getLatestBlockhash();
  const message = new TransactionMessage({
    payerKey: new PublicKey(payerKey),
    recentBlockhash: recentBlockhash.blockhash,
    instructions,
  });
  const transaction = new VersionedTransaction(message.compileToLegacyMessage());
  let fee: bigint;
  if (customFees) {
    fee = customFees.value;
  } else {
    const feeForMsg = await api.getFeeForMessage(transaction.message);
    fee = feeForMsg ?? BigInt(feesOf(config).defaultTxFee);
  }
  return {
    transaction: Buffer.from(transaction.serialize()).toString("base64"),
    details: {
      recentBlockhash: recentBlockhash.blockhash,
      lastValidBlockHeight: Number(recentBlockhash.lastValidBlockHeight),
      estimatedFee: fee.toString(),
    },
  };
}

// ---------------------------------------------------------------------------
// Bridge: build a VersionedTransaction from a bridge Transaction
// ---------------------------------------------------------------------------

export const buildVersionedTransaction = async (
  address: string,
  transaction: Transaction,
  api: ChainAPI,
  config: SolanaCoinConfig,
): Promise<
  readonly [
    VersionedTransaction,
    BlockhashWithExpiryBlockHeight,
    (signature: Buffer, recentBlockhash?: BlockhashWithExpiryBlockHeight) => VersionedTransaction,
  ]
> => {
  const recentBlockhash = await api.getLatestBlockhash();

  let web3SolanaTransaction: VersionedTransaction;
  if (transaction.raw) {
    web3SolanaTransaction = VersionedTransaction.deserialize(
      Buffer.from(transaction.raw, "base64"),
    );
    if (web3SolanaTransaction.signatures.every(sig => Buffer.from(sig).equals(DUMMY_SIGNATURE))) {
      web3SolanaTransaction.message.recentBlockhash = recentBlockhash.blockhash;
    }
  } else {
    const instructions = await buildInstructionsFromTransaction(api, config, transaction);
    const transactionMessage = new TransactionMessage({
      payerKey: new PublicKey(address),
      recentBlockhash: recentBlockhash.blockhash,
      instructions,
    });

    web3SolanaTransaction = new VersionedTransaction(transactionMessage.compileToLegacyMessage());
  }

  return [
    web3SolanaTransaction,
    recentBlockhash,
    (signature: Buffer, recentBlockhash?: BlockhashWithExpiryBlockHeight) => {
      if (recentBlockhash) {
        web3SolanaTransaction.message.recentBlockhash = recentBlockhash.blockhash;
      }
      web3SolanaTransaction.addSignature(new PublicKey(address), signature);
      return web3SolanaTransaction;
    },
  ];
};

// ---------------------------------------------------------------------------
// Shared: Command → TransactionInstruction[]
// ---------------------------------------------------------------------------

export async function buildInstructionsForCommand(
  api: ChainAPI,
  config: SolanaCoinConfig,
  command: Command,
): Promise<TransactionInstruction[]> {
  const { computeUnitMargin } = feesOf(config);
  switch (command.kind) {
    case "transfer":
      return buildTransferInstructions(api, command, computeUnitMargin);
    case "token.transfer":
      return buildTokenTransferInstructions(api, command, computeUnitMargin);
    case "token.createATA":
      return buildCreateAssociatedTokenAccountInstruction(api, command, computeUnitMargin);
    case "token.approve":
      return buildApproveTransactionInstructions(api, command, computeUnitMargin);
    case "token.revoke":
      return buildRevokeTransactionInstructions(api, command, computeUnitMargin);
    case "stake.createAccount":
      return buildStakeCreateAccountInstructions(api, command, computeUnitMargin);
    case "stake.delegate":
      return buildStakeDelegateInstructions(api, command, computeUnitMargin);
    case "stake.undelegate":
      return buildStakeUndelegateInstructions(api, command, computeUnitMargin);
    case "stake.withdraw":
      return buildStakeWithdrawInstructions(api, command, computeUnitMargin);
    case "stake.split":
      return buildStakeSplitInstructions(api, command, computeUnitMargin);
    case "raw":
      throw new Error("Raw transactions should not be built with this function");
    default:
      return assertUnreachable(command);
  }
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

async function buildInstructionsFromTransaction(
  api: ChainAPI,
  config: SolanaCoinConfig,
  tx: Transaction,
): Promise<TransactionInstruction[]> {
  const { commandDescriptor } = tx.model;
  if (commandDescriptor === undefined) {
    throw new Error("missing command descriptor");
  }
  const errorEntries = Object.entries(commandDescriptor.errors);
  if (errorEntries.length > 0) {
    trace({
      type: "solana/buildTransaction",
      message: "can not build invalid command",
      data: Object.fromEntries(errorEntries.map(([key, value]) => [key, value.message])),
      context: { commandKind: commandDescriptor.command.kind },
    });
    throw new Error("can not build invalid command");
  }
  return buildInstructionsForCommand(api, config, commandDescriptor.command);
}

async function resolveCommandFromIntent(
  api: ChainAPI,
  intent: TransactionIntent,
  memo?: string,
): Promise<Command> {
  const mintAddress = getTokenMintAddress(intent);
  if (mintAddress) {
    return resolveTokenTransferCommand(api, intent, mintAddress, memo);
  }
  return resolveNativeTransferCommand(intent, memo);
}

function resolveNativeTransferCommand(intent: TransactionIntent, memo?: string): TransferCommand {
  return {
    kind: "transfer",
    sender: intent.sender,
    recipient: intent.recipient,
    amount: Number(intent.amount),
    memo,
  };
}

export function stakeAccountSeedOfIntent(
  intent: TransactionIntent<StringMemo | MemoNotSupported, SolanaTransactionIntentData>,
): string | undefined {
  if (!("data" in intent) || intent.data.type !== "stakeAccountSeed") return undefined;
  return intent.data.value;
}

function getTokenMintAddress(intent: TransactionIntent): string | undefined {
  if (intent.asset.type === "native") return undefined;
  if ("assetReference" in intent.asset && intent.asset.assetReference) {
    return intent.asset.assetReference;
  }
  return undefined;
}

export async function resolveRecipientDescriptor(
  api: ChainAPI,
  recipient: string,
  mintAddress: string,
  tokenProgram: SolanaTokenProgram,
): Promise<TokenTransferCommand["recipientDescriptor"]> {
  const recipientTokenAccount = await getMaybeTokenAccount(recipient, api);
  if (recipientTokenAccount instanceof Error) throw recipientTokenAccount;
  if (recipientTokenAccount) {
    if (recipientTokenAccount.mint.toBase58() !== mintAddress) {
      throw new SolanaTokenAccountHoldsAnotherToken();
    }
    return {
      walletAddress: recipientTokenAccount.owner.toBase58(),
      tokenAccAddress: recipient,
      shouldCreateAsAssociatedTokenAccount: false,
      userInputType: UserInputType.ATA,
    };
  }

  const associatedAddress = (
    await findAssociatedTokenAccountPubkey(recipient, mintAddress, tokenProgram)
  ).toBase58();
  const associatedAccount = await getMaybeTokenAccount(associatedAddress, api);
  if (associatedAccount instanceof Error) throw associatedAccount;

  return {
    walletAddress: recipient,
    tokenAccAddress: associatedAddress,
    shouldCreateAsAssociatedTokenAccount: associatedAccount === undefined,
    userInputType: UserInputType.SOL,
  };
}

async function resolveTokenTransferCommand(
  api: ChainAPI,
  intent: TransactionIntent,
  mintAddress: string,
  memo?: string,
): Promise<TokenTransferCommand> {
  const mint = await getMaybeTokenMint(mintAddress, api);
  if (!mint || mint instanceof Error) {
    throw new Error(`Cannot resolve mint account for ${mintAddress}`);
  }

  const mintAccount = mint.info;
  const resolvedProgram = tokenProgramOfMint(mint);
  const mintDecimals = mintAccount.decimals;

  const senderAta = await findAssociatedTokenAccountPubkey(
    intent.sender,
    mintAddress,
    resolvedProgram,
  );

  const command: TokenTransferCommand = {
    kind: "token.transfer",
    ownerAddress: intent.sender,
    ownerAssociatedTokenAccountAddress: senderAta.toBase58(),
    recipientDescriptor: await resolveRecipientDescriptor(
      api,
      intent.recipient,
      mintAddress,
      resolvedProgram,
    ),
    amount: Number(intent.amount),
    mintAddress,
    mintDecimals,
    tokenId: mintAddress,
    memo,
    tokenProgram: resolvedProgram,
  };

  // Token-2022 tokens may have a transfer-fee extension that requires the
  // instruction to include the calculated fee. Two code paths:
  //
  //  • Normal send: `calculateToken2022TransferFees` takes the NET amount the
  //    recipient should receive and computes `transferAmountIncludingFee` (> net).
  //
  //  • Send all: `computeTransferFeeFromTotal` takes the TOTAL balance
  //    (= amount deducted from ATA) and derives the fee from that total, so
  //    `transferAmountIncludingFee == balance` and the instruction won't exceed
  //    the sender's holdings.
  if (resolvedProgram === PARSED_PROGRAMS.SPL_TOKEN_2022) {
    const transferFeeConfigExt = mintAccount.extensions?.find(
      (ext): ext is TransferFeeConfigExt => ext.extension === "transferFeeConfig",
    );
    if (transferFeeConfigExt) {
      const { epoch } = await api.getEpochInfo();
      command.extensions = {
        transferFee: transferFeeForIntent(
          intent.amount,
          intent.useAllAmount,
          transferFeeConfigExt.state,
          epoch,
        ),
      };
    }
  }

  return command;
}
