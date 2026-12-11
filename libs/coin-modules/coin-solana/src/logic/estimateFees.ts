import type {
  FeeEstimation,
  MemoNotSupported,
  StringMemo,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { SolanaTokenAccountHoldsAnotherToken } from "../errors";
import { VersionedTransaction as OnChainTransaction } from "@solana/web3.js";
import BigNumber from "bignumber.js";
import { isSolanaStakingTransactionIntent } from "../logic";
import {
  buildVersionedTransaction,
  resolveRecipientDescriptor,
  stakeAccountSeedOfIntent,
} from "./craftTransaction";
import type { SolanaCoinConfig } from "../config";
import { ChainAPI } from "../network";
import { PARSED_PROGRAMS } from "../network/chain/program/constants";
import {
  getMaybeTokenMint,
  getStakeAccountAddressWithSeed,
  getStakeAccountMinimumBalanceForRentExemption,
  type ParsedOnChainMintWithInfo,
} from "../network/chain/web3";
import type { TransferFeeConfigExt } from "../network/chain/account/tokenExtensions";
import {
  findAssociatedTokenAccountAddress,
  getAtaDataLengthForMint,
  transferFeeForIntent,
  tokenProgramOfMint,
} from "../helpers/token";
import { validateMemo } from "./validateMemo";
import type {
  SolanaTokenProgram,
  SolanaTransactionIntentData,
  TokenTransferCommand,
  Transaction,
  TransactionModel,
  TransferFeeCalculated,
} from "../types";
import { UserInputType } from "../types";
import { defaultLedgerValidatorOf, feesOf, refreshesBlockhash, assertUnreachable } from "../utils";

const BASE_TRANSACTION: Transaction = {
  family: "solana",
  amount: new BigNumber(0),
  useAllAmount: false,
  recipient: "",
  model: { kind: "transfer", uiState: {} },
};

/**
 *
 * @param logger - The logger injected by the caller
 * @param api - The Solana API client
 * @param intent - The transaction intent
 * @param _customFeesParameters - The custom fees parameters (not used in this implementation)
 * @returns The estimated fees as a FeeEstimation object
 */
export async function estimateFees(
  logger: Logger,
  api: ChainAPI,
  config: SolanaCoinConfig,
  intent: TransactionIntent<StringMemo | MemoNotSupported, SolanaTransactionIntentData>,
  _customFeesParameters?: FeeEstimation["parameters"],
): Promise<FeeEstimation> {
  if ("data" in intent && intent.data.type === "buffer") {
    let transaction: OnChainTransaction;
    try {
      transaction = OnChainTransaction.deserialize(intent.data.value);
    } catch {
      throw new Error("Invalid or unsupported raw transaction");
    }

    const { message } = transaction;
    // The framework reuses this value as `customFees`, so it must price what crafting will sign.
    if (refreshesBlockhash(transaction)) {
      message.recentBlockhash = (await api.getLatestBlockhash()).blockhash;
    }

    return {
      value: BigInt(
        (await api.getFeeForMessage(message.serialize())) ?? feesOf(config).defaultTxFee,
      ),
    };
  }

  const kind = mapIntentToTxKind(intent);
  // `craftTransaction` reads the program off the mint, so the dummy has to be measured on it too.
  const mint = await getMaybeMintOfIntent(api, intent);
  const { fee, isDefault: feeIsDefault } = await priceTxFee(
    logger,
    api,
    config,
    intent.sender,
    kind,
    mint ? tokenProgramOfMint(mint) : resolveTokenProgramFromAsset(intent.asset),
    // A Token-2022 transfer instruction reads the mint on chain, so the dummy needs the real one.
    "assetReference" in intent.asset ? intent.asset.assetReference : undefined,
    pricedMemo(intent),
  );

  if (TOKEN_AUTHORITY_TYPES.has(intent.type)) {
    const ownerTokenAccount = mint && (await ownerAssociatedTokenAccount(intent, mint));
    const ataRent = intent.type === "token.createATA" && mint ? await ownerAtaRent(api, mint) : 0n;
    const parameters = {
      ...(ownerTokenAccount ? { ownerTokenAccount } : {}),
      ...(ataRent > 0n ? { tokenAccountDeposit: ataRent } : {}),
    };
    return {
      value: BigInt(fee) + ataRent,
      ...(Object.keys(parameters).length > 0 ? { parameters } : {}),
    };
  }

  const opensStakeAccount = intent.type === "stake.createAccount" || intent.type === "stake.split";
  if (opensStakeAccount) {
    const isCreation = intent.type === "stake.createAccount";
    const seed = stakeAccountSeedOfIntent(intent);
    const [stakeAccountAddress, stakeAccountRent, unstake] = await Promise.all([
      seed ? getStakeAccountAddressWithSeed({ fromAddress: intent.sender, seed }) : undefined,
      isCreation ? getStakeAccountMinimumBalanceForRentExemption(api) : undefined,
      isCreation ? priceUnstakeReserve(logger, api, config, intent.sender) : NO_UNSTAKE_RESERVE,
    ]);
    return {
      value: BigInt(fee),
      parameters: {
        ...(stakeAccountRent !== undefined
          ? {
              stakeAccountRent: BigInt(stakeAccountRent),
              reserve: BigInt(fee) + unstake.reserve,
              ...(feeIsDefault || unstake.isDefault ? { defaultFeeUsed: true } : {}),
            }
          : {}),
        ...(stakeAccountAddress ? { stakeAccountAddress } : {}),
      },
    };
  }

  const transferFee = mint && (await getMaybeTransferFee(api, intent, mint));
  const destination = mint ? await recipientTokenDestination(api, intent, mint) : undefined;
  const parameters = {
    ...(transferFee ? { transferFee } : {}),
    ...(destination
      ? {
          ...(destination.tokenAccount ? { recipientTokenAccount: destination.tokenAccount } : {}),
          ...(destination.walletAddress
            ? { recipientWalletAddress: destination.walletAddress }
            : {}),
          userInputType: destination.userInputType,
          ...(destination.ataRent > 0n ? { tokenAccountDeposit: destination.ataRent } : {}),
        }
      : {}),
  };
  return {
    value: BigInt(fee) + (destination?.ataRent ?? 0n),
    ...(Object.keys(parameters).length > 0 ? { parameters } : {}),
  };
}

type PricedReserve = { reserve: bigint; isDefault: boolean };

const NO_UNSTAKE_RESERVE: PricedReserve = { reserve: 0n, isDefault: false };

async function priceUnstakeReserve(
  logger: Logger,
  api: ChainAPI,
  config: SolanaCoinConfig,
  sender: string,
): Promise<PricedReserve> {
  try {
    const [undelegate, withdraw] = await Promise.all([
      priceTxFee(logger, api, config, sender, "stake.undelegate"),
      priceTxFee(logger, api, config, sender, "stake.withdraw"),
    ]);
    return {
      reserve: BigInt(undelegate.fee + withdraw.fee),
      isDefault: undelegate.isDefault || withdraw.isDefault,
    };
  } catch {
    return NO_UNSTAKE_RESERVE;
  }
}

/** Best-effort: a failure only makes send-max marginally less generous. */
export async function unstakeReserve(
  logger: Logger,
  api: ChainAPI,
  config: SolanaCoinConfig,
  sender: string,
): Promise<bigint> {
  return (await priceUnstakeReserve(logger, api, config, sender)).reserve;
}

async function ownerAtaRent(api: ChainAPI, mint: ParsedOnChainMintWithInfo): Promise<bigint> {
  return BigInt(await api.getMinimumBalanceForRentExemption(getAtaDataLengthForMint(mint)));
}

/** The descriptor also feeds the device screen, so it is resolved once and returned whole. */
async function recipientTokenDestination(
  api: ChainAPI,
  intent: TransactionIntent<StringMemo | MemoNotSupported>,
  mint: ParsedOnChainMintWithInfo,
): Promise<
  | {
      tokenAccount?: string;
      walletAddress?: string;
      userInputType: string;
      ataRent: bigint;
    }
  | undefined
> {
  if (!intent.recipient) return undefined;
  const mintAddress = "assetReference" in intent.asset ? intent.asset.assetReference : undefined;
  if (!mintAddress) return undefined;

  let descriptor;
  try {
    descriptor = await resolveRecipientDescriptor(
      api,
      intent.recipient,
      mintAddress,
      tokenProgramOfMint(mint),
    );
  } catch (error) {
    // A mismatched recipient is for `validateIntent` to report; throwing here would fail the whole
    // preparation and surface as a crash instead of a field error.
    if (error instanceof SolanaTokenAccountHoldsAnotherToken) return undefined;
    throw error;
  }
  const ataRent = descriptor.shouldCreateAsAssociatedTokenAccount
    ? BigInt(await api.getMinimumBalanceForRentExemption(getAtaDataLengthForMint(mint)))
    : 0n;

  // Exclusive, as the device expects: an account that exists is named, one that does not is opened.
  return descriptor.shouldCreateAsAssociatedTokenAccount
    ? { walletAddress: descriptor.walletAddress, userInputType: descriptor.userInputType, ataRent }
    : {
        tokenAccount: descriptor.tokenAccAddress,
        userInputType: descriptor.userInputType,
        ataRent,
      };
}

async function getMaybeMintOfIntent(
  api: ChainAPI,
  intent: TransactionIntent<StringMemo | MemoNotSupported>,
): Promise<ParsedOnChainMintWithInfo | undefined> {
  const mintAddress = "assetReference" in intent.asset ? intent.asset.assetReference : undefined;
  if (intent.asset.type === "native" || !mintAddress) return undefined;

  const mint = await getMaybeTokenMint(mintAddress, api);
  return !mint || mint instanceof Error ? undefined : mint;
}

function resolveTokenProgramFromAsset(
  asset: TransactionIntent["asset"],
): SolanaTokenProgram | undefined {
  if (asset.type === "native") return undefined;
  if (asset.type === PARSED_PROGRAMS.SPL_TOKEN_2022) return PARSED_PROGRAMS.SPL_TOKEN_2022;
  return PARSED_PROGRAMS.SPL_TOKEN;
}

async function getMaybeTransferFee(
  api: ChainAPI,
  intent: TransactionIntent<StringMemo | MemoNotSupported>,
  mint: ParsedOnChainMintWithInfo,
): Promise<TransferFeeCalculated | undefined> {
  const transferFeeConfigExt = mint.info.extensions?.find(
    tokenExt => tokenExt.extension === "transferFeeConfig",
  ) as TransferFeeConfigExt | undefined;
  if (!transferFeeConfigExt) return undefined;

  const { epoch } = await api.getEpochInfo();
  return transferFeeForIntent(
    intent.amount,
    intent.useAllAmount,
    transferFeeConfigExt.state,
    epoch,
  );
}

export async function estimateTxFee(
  logger: Logger,
  api: ChainAPI,
  config: SolanaCoinConfig,
  address: string,
  kind: TransactionModel["kind"],
  tokenProgram?: SolanaTokenProgram,
  mintAddress?: string,
  memo?: string,
): Promise<number> {
  return (await priceTxFee(logger, api, config, address, kind, tokenProgram, mintAddress, memo))
    .fee;
}

type PricedFee = { fee: number; isDefault: boolean };

async function priceTxFee(
  logger: Logger,
  api: ChainAPI,
  config: SolanaCoinConfig,
  address: string,
  kind: TransactionModel["kind"],
  tokenProgram?: SolanaTokenProgram,
  mintAddress?: string,
  memo?: string,
): Promise<PricedFee> {
  const tx = await createDummyTx(config, address, kind, tokenProgram, mintAddress, memo);
  const [onChainTx] = await buildVersionedTransaction(logger, address, tx, api, config);

  let fee = await api.getFeeForMessage(onChainTx.message.serialize());

  if (typeof fee !== "number") {
    logger("debug", `Solana api.getFeeForMessage returned invalid fee: <${fee}>`);
    fee = await retryWithNewBlockhash(logger, api, config, onChainTx);
  }

  if (typeof fee === "number") return { fee, isDefault: false };

  logger(
    "error",
    `Solana unexpected fee: <${fee}>, after retry with a new blockhash. Fallback to the default.`,
  );
  return { fee: feesOf(config).defaultTxFee, isDefault: true };
}

const createDummyTx = (
  config: SolanaCoinConfig,
  address: string,
  kind: TransactionModel["kind"],
  tokenProgram?: SolanaTokenProgram,
  mintAddress?: string,
  memo?: string,
) => {
  switch (kind) {
    case "transfer":
      return createDummyTransferTx(address, memo);
    case "stake.createAccount":
      return createDummyStakeCreateAccountTx(config, address);
    case "stake.delegate":
      return createDummyStakeDelegateTx(address);
    case "stake.undelegate":
      return createDummyStakeUndelegateTx(address);
    case "stake.withdraw":
      return createDummyStakeWithdrawTx(address);
    case "token.transfer":
      return createDummyTokenTransferTx(address, tokenProgram, mintAddress, memo);
    case "token.approve":
      return createDummyTokenApproveTx(address, tokenProgram);
    case "token.revoke":
      return createDummyTokenRevokeTx(address, tokenProgram);
    case "stake.split":
      return createDummyStakeSplitTx(address);
    case "token.createATA":
      return createDummyTokenCreateATATx(address, tokenProgram);
    case "raw":
      throw new Error(`not implemented for <${kind}>`);
    default:
      return assertUnreachable(kind);
  }
};

/**
 * A memo costs compute units, which the compute-unit price charges: a transfer estimated without it
 * can fall short of its fee, a send-all of rent. An oversized one is for `validateIntent` to report, and would
 * overflow the dummy.
 */
function pricedMemo(intent: TransactionIntent<StringMemo | MemoNotSupported>): string | undefined {
  const memo = "memo" in intent && intent.memo.type === "string" ? intent.memo.value : undefined;
  return memo !== undefined && validateMemo(memo) ? memo : undefined;
}

const createDummyTransferTx = (address: string, memo?: string): Transaction => {
  return {
    ...BASE_TRANSACTION,
    model: {
      kind: "transfer",
      uiState: {},
      commandDescriptor: {
        command: {
          kind: "transfer",
          amount: 0,
          recipient: address,
          sender: address,
          memo,
        },
        ...commandDescriptorCommons,
      },
    },
  };
};

const createDummyStakeCreateAccountTx = async (
  config: SolanaCoinConfig,
  address: string,
): Promise<Transaction> => {
  return {
    ...BASE_TRANSACTION,
    model: {
      kind: "stake.createAccount",
      uiState: {} as any,
      commandDescriptor: {
        command: {
          kind: "stake.createAccount",
          amount: 0,
          delegate: {
            voteAccAddress: defaultLedgerValidatorOf(config).voteAccount,
          },
          fromAccAddress: address,
          seed: "",
          stakeAccAddress: await getStakeAccountAddressWithSeed({ fromAddress: address, seed: "" }),
          stakeAccRentExemptAmount: 2282880,
        },
        ...commandDescriptorCommons,
      },
    },
  };
};

const createDummyStakeDelegateTx = (address: string): Transaction => {
  return {
    ...BASE_TRANSACTION,
    model: {
      kind: "stake.delegate",
      uiState: {} as any,
      commandDescriptor: {
        command: {
          kind: "stake.delegate",
          authorizedAccAddr: address,
          stakeAccAddr: randomAddresses[0],
          voteAccAddr: randomAddresses[1],
        },
        ...commandDescriptorCommons,
      },
    },
  };
};

const createDummyStakeUndelegateTx = (address: string): Transaction => {
  return {
    ...BASE_TRANSACTION,
    model: {
      kind: "stake.undelegate",
      uiState: {} as any,
      commandDescriptor: {
        command: {
          kind: "stake.undelegate",
          authorizedAccAddr: address,
          stakeAccAddr: randomAddresses[0],
        },
        ...commandDescriptorCommons,
      },
    },
  };
};

const createDummyStakeWithdrawTx = (address: string): Transaction => {
  return {
    ...BASE_TRANSACTION,
    model: {
      kind: "stake.withdraw",
      uiState: {} as any,
      commandDescriptor: {
        command: {
          kind: "stake.withdraw",
          amount: 0,
          authorizedAccAddr: address,
          stakeAccAddr: randomAddresses[0],
          toAccAddr: address,
        },
        ...commandDescriptorCommons,
      },
    },
  };
};

const createDummyTokenTransferTx = (
  address: string,
  tokenProgram: SolanaTokenProgram = PARSED_PROGRAMS.SPL_TOKEN,
  mintAddress: string = randomAddresses[0],
  memo?: string,
): Transaction => {
  const command: TokenTransferCommand = {
    kind: "token.transfer",
    amount: 0,
    mintAddress,
    mintDecimals: 0,
    tokenId: "",
    ownerAddress: address,
    ownerAssociatedTokenAccountAddress: randomAddresses[1],
    recipientDescriptor: {
      walletAddress: randomAddresses[1],
      tokenAccAddress: randomAddresses[2],
      shouldCreateAsAssociatedTokenAccount: true,
      userInputType: UserInputType.SOL,
    },
    tokenProgram,
    memo,
  };

  // Token-2022 tokens with a transfer-fee extension use a different
  // instruction (transferCheckedWithFee) that consumes more compute units.
  // Include a dummy transferFee so buildTokenTransferInstructions picks the
  // right instruction variant for fee estimation.
  if (tokenProgram === PARSED_PROGRAMS.SPL_TOKEN_2022) {
    command.extensions = {
      transferFee: {
        feePercent: 0,
        maxTransferFee: 0,
        transferFee: 0,
        feeBps: 0,
        transferAmountIncludingFee: 0,
        transferAmountExcludingFee: 0,
      },
    };
  }

  return {
    ...BASE_TRANSACTION,
    model: {
      kind: "token.transfer",
      uiState: {} as any,
      commandDescriptor: {
        command,
        ...commandDescriptorCommons,
      },
    },
  };
};

const createDummyStakeSplitTx = (address: string): Transaction => {
  return {
    ...BASE_TRANSACTION,
    model: {
      kind: "stake.split",
      uiState: {} as any,
      commandDescriptor: {
        command: {
          kind: "stake.split",
          authorizedAccAddr: address,
          stakeAccAddr: randomAddresses[0],
          amount: 0,
          seed: "",
          splitStakeAccAddr: randomAddresses[1],
        },
        ...commandDescriptorCommons,
      },
    },
  };
};

const createDummyTokenCreateATATx = (
  address: string,
  tokenProgram: SolanaTokenProgram = PARSED_PROGRAMS.SPL_TOKEN,
): Transaction => {
  return {
    ...BASE_TRANSACTION,
    model: {
      kind: "token.createATA",
      uiState: {} as any,
      commandDescriptor: {
        command: {
          kind: "token.createATA",
          owner: address,
          mint: randomAddresses[0],
          associatedTokenAccountAddress: randomAddresses[1],
          tokenProgram,
        },
        ...commandDescriptorCommons,
      },
    },
  };
};

const createDummyTokenApproveTx = (
  address: string,
  tokenProgram: SolanaTokenProgram = PARSED_PROGRAMS.SPL_TOKEN,
): Transaction => {
  return {
    ...BASE_TRANSACTION,
    model: {
      kind: "token.approve",
      uiState: {} as any,
      commandDescriptor: {
        command: {
          kind: "token.approve",
          account: randomAddresses[0],
          mintAddress: randomAddresses[1],
          recipientDescriptor: {
            walletAddress: randomAddresses[1],
            tokenAccAddress: randomAddresses[2],
            shouldCreateAsAssociatedTokenAccount: true,
            userInputType: UserInputType.SOL,
          },
          owner: address,
          amount: 0,
          decimals: 0,
          tokenProgram,
        },
        ...commandDescriptorCommons,
      },
    },
  };
};

const createDummyTokenRevokeTx = (
  address: string,
  tokenProgram: SolanaTokenProgram = PARSED_PROGRAMS.SPL_TOKEN,
): Transaction => {
  return {
    ...BASE_TRANSACTION,
    model: {
      kind: "token.revoke",
      uiState: {} as any,
      commandDescriptor: {
        command: {
          kind: "token.revoke",
          account: randomAddresses[0],
          owner: address,
          tokenProgram,
        },
        ...commandDescriptorCommons,
      },
    },
  };
};

const commandDescriptorCommons = {
  errors: {},
  fee: 0,
  warnings: {},
};

const randomAddresses = [
  "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM",
  "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ",
  "AVHhsobqNw3b3XD43fz7Crq3d3UxFYZfHAByh7ogZoeN",
  "FvbvvXMY4Rf1AtGG7UHJUesjt8FFgPnPy6o83Dna9mXK",
  "AEtRo9MKfLqGtjvxdz8H93R7SQxXLEkibVSJbs9XKnD1",
];

async function retryWithNewBlockhash(
  logger: Logger,
  api: ChainAPI,
  config: SolanaCoinConfig,
  onChainTx: OnChainTransaction,
) {
  if (onChainTx.message.recentBlockhash === undefined) {
    throw new Error("expected recentBlockhash");
  }

  onChainTx.message.recentBlockhash = await waitNextBlockhash(
    logger,
    api,
    config,
    onChainTx.message.recentBlockhash,
  );

  return api.getFeeForMessage(onChainTx.message.serialize());
}

function sleep(durationMS: number): Promise<void> {
  return new Promise(res => setTimeout(res, durationMS));
}

async function waitNextBlockhash(
  logger: Logger,
  api: ChainAPI,
  config: SolanaCoinConfig,
  currentBlockhash: string,
) {
  const { blockhashRetries, blockhashRetryDelayMs: sleepTimeMS } = feesOf(config);
  for (let i = 0; i < blockhashRetries; i++) {
    logger("info", `sleeping for ${sleepTimeMS} ms, waiting for a new blockhash`);
    await sleep(sleepTimeMS);
    const blockhash = await api.getLatestBlockhash();
    if (blockhash.blockhash !== currentBlockhash) {
      logger("info", "got a new blockhash");
      return blockhash.blockhash;
    }
    logger("info", "got same blockhash");
  }

  throw new Error("next blockhash timeout");
}

const TOKEN_AUTHORITY_TYPES = new Set(["token.createATA", "token.approve", "token.revoke"]);

async function ownerAssociatedTokenAccount(
  intent: TransactionIntent<StringMemo | MemoNotSupported>,
  mint: ParsedOnChainMintWithInfo,
): Promise<string | undefined> {
  const mintAddress = "assetReference" in intent.asset ? intent.asset.assetReference : undefined;
  if (!mintAddress) return undefined;

  return findAssociatedTokenAccountAddress({
    owner: intent.sender,
    mint: mintAddress,
    program: tokenProgramOfMint(mint),
  });
}

const MEASURABLE_KINDS = new Set<string>([
  "transfer",
  "token.transfer",
  "token.approve",
  "token.revoke",
  "stake.createAccount",
  "stake.delegate",
  "stake.undelegate",
  "stake.withdraw",
  "stake.split",
  "token.createATA",
]);

function mapIntentToTxKind(
  intent: TransactionIntent<StringMemo | MemoNotSupported>,
): TransactionModel["kind"] {
  if (!MEASURABLE_KINDS.has(intent.type)) {
    return intent.asset.type === "native" ? "transfer" : "token.transfer";
  }
  if (isSolanaStakingTransactionIntent(intent) || intent.type.startsWith("token.")) {
    return intent.type as TransactionModel["kind"];
  }
  if (intent.asset.type !== "native") {
    return "token.transfer";
  }
  return "transfer";
}
