import { NetworkError, SolanaTxConfirmationTimeout } from "../../errors";
import type { ParsedOnChainTokenAccount } from "./web3";
import type { ParsedTransaction, SignatureInfo, SignaturesOptions } from "./parsedTransaction";
import {
  getTokenSize,
  TOKEN_2022_PROGRAM_ADDRESS,
  TOKEN_PROGRAM_ADDRESS,
} from "@solana-program/token-2022";
import {
  type AccountMeta,
  type Address,
  type Base58EncodedBytes,
  address as toAddress,
  blockhash as toBlockhash,
  isSolanaError,
  SOLANA_ERROR__JSON_RPC__SERVER_ERROR_FILTER_TRANSACTION_NOT_FOUND,
  SOLANA_ERROR__JSON_RPC__SERVER_ERROR_LONG_TERM_STORAGE_UNREACHABLE,
  SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE,
  type Base64EncodedWireTransaction,
  type Commitment,
  type Instruction,
  type ReadonlyUint8Array,
  type Signature,
  type TransactionError,
  type TransactionMessageBytesBase64,
} from "@solana/kit";
import { stringifyJsonWithBigInts } from "@solana/rpc-spec-types";
import ky from "ky";
import { findAssociatedTokenAccountAddress } from "../../helpers/token";
import type { ParsedAccountData } from "./account/parsedAccountData";
import { paginatedProgramAccounts, type ProgramAccount } from "./rpc/program-accounts";
import { STAKE_PROGRAM_ADDRESS } from "@solana-program/stake";
import { resolveExtraAccountMetasForExecute } from "@solana-program/token-2022";
import { clearSharedTokenAccounts, sharedTokenAccounts } from "./sharedTokenAccounts";
import { createKitRpc, createKitRpcSubscriptions } from "./kitRpc";
import { compileUnsignedTransaction, serializeTransaction } from "./transaction";
import {
  getSetComputeUnitLimitInstruction,
  getSetComputeUnitPriceInstruction,
} from "@solana-program/compute-budget";
import { SYSTEM_PROGRAM_ADDRESS } from "@solana-program/system";
import { waitForConfirmation } from "./confirmation";
import { SolanaTokenProgram } from "../../types";
import { DEFAULT_NODE_RETRIES, DEFAULT_NODE_RETRY_DELAY_MS } from "../../constants";

export const LATEST_BLOCKHASH_MOCK = "EEbZs6DmDyDjucyYbo3LwVJU7pQYuVopYcYTSEZXskW3";
export const LAST_VALID_BLOCK_HEIGHT_MOCK = 280064048;

export type Config = {
  readonly endpoint: string;
  readonly confirmationTimeoutMs?: number | undefined;
  readonly retries?: number | undefined;
  readonly retryDelayMs?: number | undefined;
  readonly minPriorityFee?: number;
};

export type EpochInfo = Readonly<{
  epoch: number;
  slotIndex: number;
  slotsInEpoch: number;
  absoluteSlot: number;
  blockHeight?: number;
  transactionCount?: number;
}>;

export type PrioritizationFee = Readonly<{ slot: number; prioritizationFee: number }>;

export type BlockhashWithExpiryBlockHeight = Readonly<{
  blockhash: string;
  lastValidBlockHeight: number;
}>;

export type ChainAccount = {
  data: ParsedAccountData | [string, "base64"];
  executable: boolean;
  lamports: number;
  owner: string;
};

type KitAccount = {
  data: { parsed: unknown; program: string; space: bigint } | [string, "base64"];
  executable: boolean;
  lamports: bigint;
  owner: string;
};

function bigIntsToNumbers(value: unknown): unknown {
  if (typeof value === "bigint") return Number(value);
  if (Array.isArray(value)) return value.map(bigIntsToNumbers);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, bigIntsToNumbers(v)]));
  }
  return value;
}

function toChainAccount({ data, executable, lamports, owner }: KitAccount): ChainAccount {
  return {
    data: bigIntsToNumbers(data) as ChainAccount["data"],
    executable,
    lamports: Number(lamports),
    owner,
  };
}

export type SimulationOptions = (
  | { sigVerify: true; replaceRecentBlockhash: false }
  | { sigVerify: false; replaceRecentBlockhash: boolean }
) & {
  commitment?: Commitment;
};

export type SimulationResult = {
  context: { slot: number };
  value: {
    err: TransactionError | null;
    logs: string[] | null;
    unitsConsumed?: number;
    returnData?: { programId: string; data: [string, "base64"] } | null;
  };
};

export type TokenAccountsByOwner = {
  context: { slot: number };
  value: ParsedOnChainTokenAccount[];
};

export type InflationReward = {
  amount: number;
  commission: number | null;
  effectiveSlot: number;
  epoch: number;
  postBalance: number;
};

export type ChainAPI = Readonly<{
  getBalance: (address: string) => Promise<number>;

  getLatestBlockhash: (commitment?: Commitment) => Promise<BlockhashWithExpiryBlockHeight>;

  getLatestBlockhashAndContext: (
    commitment?: Commitment,
  ) => Promise<{ context: { slot: number }; value: BlockhashWithExpiryBlockHeight }>;

  getBlockTime: (slot: number) => Promise<number | null>;

  isBlockhashValid: (blockhash: string, commitment: Commitment) => Promise<boolean>;

  getFeeForMessage: (message: ReadonlyUint8Array) => Promise<number | null>;

  getParsedTokenAccountsByOwner: (address: string) => Promise<TokenAccountsByOwner>;

  getParsedToken2022AccountsByOwner: (address: string) => Promise<TokenAccountsByOwner>;

  getStakeAccountsByWithdrawAuth: (authAddr: string) => Promise<ProgramAccount[]>;

  getInflationReward: (addresses: string[]) => Promise<Array<InflationReward | null>>;

  getVoteAccounts: () => Promise<{
    current: Array<{ activatedStake: number; commission: number; votePubkey: string }>;
  }>;

  getSignaturesForAddress: (address: string, opts?: SignaturesOptions) => Promise<SignatureInfo[]>;

  getSignaturesForAddressBatch: (
    requests: Array<{ address: string; opts?: SignaturesOptions }>,
  ) => Promise<SignatureInfo[][]>;

  getParsedTransactions: (signatures: string[]) => Promise<Array<ParsedTransaction | null>>;

  getAccountInfo: (address: string) => Promise<ChainAccount | null>;

  getAccountBytes: (address: string) => Promise<Uint8Array | null>;

  resolveTransferHookAccounts: (params: {
    hookProgram: Address;
    source: Address;
    mint: Address;
    destination: Address;
    owner: Address;
    amount: bigint;
  }) => Promise<AccountMeta<Address>[]>;

  getMultipleAccounts: (addresses: string[]) => Promise<Array<ChainAccount | null>>;

  sendRawTransaction: (
    buffer: Buffer,
    recentBlockhash?: BlockhashWithExpiryBlockHeight,
  ) => Promise<string>;

  simulateTransaction: (
    transaction: Uint8Array,
    options: SimulationOptions,
  ) => Promise<SimulationResult>;

  findAssocTokenAccAddress: (
    owner: string,
    mint: string,
    program: SolanaTokenProgram,
  ) => Promise<string>;

  getAssocTokenAccMinNativeBalance: () => Promise<number>;

  getMinimumBalanceForRentExemption: (dataLength: number) => Promise<number>;

  getStakeMinimumDelegation: () => Promise<number>;

  getEpochInfo: () => Promise<EpochInfo>;

  getRecentPrioritizationFees: (accounts: string[]) => Promise<PrioritizationFee[]>;

  getSimulationComputeUnits: (
    instructions: Array<Instruction>,
    payer: string,
  ) => Promise<number | null>;

  config: Config;
}>;

// Production builds of Kit replace the message with decoding instructions: rebuild a readable
// reason from the context instead.
const describeError = (e: unknown): string => {
  if (!isSolanaError(e)) return e instanceof Error ? e.message : "Unknown Solana error";
  const context: Record<string, unknown> = e.context;
  const { __code, __serverMessage, statusCode, message, headers: _headers, ...details } = context;
  if (typeof __serverMessage === "string") return __serverMessage;
  if (typeof statusCode === "number")
    return `HTTP ${statusCode} ${typeof message === "string" ? message : ""}`.trim();
  const detail = Object.keys(details).length > 0 ? ` ${stringifyJsonWithBigInts(details)}` : "";
  return `Solana error #${String(__code)}${detail}`;
};

// Naive mode, allow us to filter in sentry all this error coming from Sol RPC node
const remapErrors = (e: unknown) => {
  // An expired confirmation is an outcome, not a transport failure: flattening it would hide it
  // from the caller, who needs `SolanaTxConfirmationTimeout` to tell it from a rejection.
  if (e instanceof NetworkError || e instanceof SolanaTxConfirmationTimeout) {
    throw e;
  }

  throw new NetworkError(describeError(e), undefined, { cause: e });
};

type RetryPolicy = { retries: number; retryDelayMs: number };

// The proxy answers a rate limit with a JSON-RPC error over HTTP 200, so ky's status-based retry
// never sees it.
const RETRYABLE_MESSAGES = [
  "Failed to query long-term storage; please try again",
  "Upstream returned 429",
];

const remapErrorsWithRetry = <P extends Promise<T>, T>(
  callback: () => P,
  policy: RetryPolicy,
  attempt = 0,
) => {
  return (e: unknown): T | Promise<T> => {
    if (
      attempt < policy.retries &&
      e instanceof Error &&
      (isSolanaError(e, SOLANA_ERROR__JSON_RPC__SERVER_ERROR_LONG_TERM_STORAGE_UNREACHABLE) ||
        RETRYABLE_MESSAGES.some(m => describeError(e).includes(m)))
    ) {
      const wait = policy.retryDelayMs * 2 ** attempt;
      return new Promise<void>(resolve => setTimeout(resolve, wait)).then(() =>
        callback().catch(remapErrorsWithRetry(callback, policy, attempt + 1)),
      );
    }
    return remapErrors(e);
  };
};

/*
NOTE: https://github.com/sindresorhus/ky?tab=readme-ov-file#retry
defaults values are set here https://github.com/sindresorhus/ky/blob/b49cd03d8673ea522a29bae4ef6b4672cf23201b/source/utils/normalize.ts#L14
*/
const kyNoTimeout = ky.create({
  timeout: false,
  retry: {
    limit: 3,
    statusCodes: [408, 413, 429, 500, 502, 503, 504],
    methods: ["get", "post", "put", "head", "delete", "options", "trace"],
  },
});

// https://github.com/anza-xyz/agave/blob/abfc33086c3eda73f89c0105e329a31c6b147ed0/rpc-client-api/src/custom_error.rs#L31
const JSON_RPC_SERVER_ERROR_FILTER_TRANSACTION_NOT_FOUND = -32020;

const DEFAULT_COMMITMENT: Commitment = "confirmed";

export function getChainAPI(
  config: Config,
  logger?: (url: string, options: any) => void,
): ChainAPI {
  const rpc = createKitRpc({ endpoint: config.endpoint, httpClient: kyNoTimeout, logger });

  const retryPolicy: RetryPolicy = {
    retries: config.retries ?? DEFAULT_NODE_RETRIES,
    retryDelayMs: config.retryDelayMs ?? DEFAULT_NODE_RETRY_DELAY_MS,
  };

  const programAccounts = paginatedProgramAccounts({
    endpoint: config.endpoint,
    http: kyNoTimeout,
    logger,
    readAllAtOnce: (programId, filters) =>
      rpc
        .getProgramAccounts(toAddress(programId), {
          commitment: DEFAULT_COMMITMENT,
          encoding: "jsonParsed",
          filters: filters.map(({ memcmp }) => ({
            memcmp: {
              bytes: memcmp.bytes as Base58EncodedBytes,
              encoding: "base58",
              offset: BigInt(memcmp.offset),
            },
          })),
        })
        .send()
        .then(accounts =>
          accounts.map(({ pubkey, account }) => ({ pubkey, account: toChainAccount(account) })),
        ),
  });

  const simulateTransaction = (
    transaction: Uint8Array,
    { commitment = DEFAULT_COMMITMENT, ...verification }: SimulationOptions,
  ): Promise<SimulationResult> =>
    rpc
      .simulateTransaction(
        Buffer.from(transaction).toString("base64") as Base64EncodedWireTransaction,
        { commitment, encoding: "base64", ...verification },
      )
      .send()
      .then(({ context, value }) => ({
        context: { slot: Number(context.slot) },
        value: {
          err: bigIntsToNumbers(value.err) as TransactionError | null,
          logs: value.logs,
          ...(value.unitsConsumed !== undefined
            ? { unitsConsumed: Number(value.unitsConsumed) }
            : {}),
          returnData: value.returnData ?? null,
        },
      }));

  const getMinimumBalanceForRentExemption = (dataLength: number) =>
    rpc
      .getMinimumBalanceForRentExemption(BigInt(dataLength), { commitment: DEFAULT_COMMITMENT })
      .send()
      .then(Number)
      .catch(remapErrors);

  // Shared across `ChainAPI` instances: one sync reads the same token accounts from `getBalance`,
  // the token account shapes and `listOperations`, each with its own instance.
  const getTokenAccountsByOwner = (
    address: string,
    programId: Address,
  ): Promise<TokenAccountsByOwner> => {
    const callback = () =>
      rpc
        .getTokenAccountsByOwner(
          toAddress(address),
          { programId },
          { commitment: DEFAULT_COMMITMENT, encoding: "jsonParsed" },
        )
        .send()
        .then(({ context, value }) => ({
          context: { slot: Number(context.slot) },
          value: value.map(({ pubkey, account }) => ({
            pubkey,
            account: toChainAccount(account) as ParsedOnChainTokenAccount["account"],
          })),
        }));
    return sharedTokenAccounts(config.endpoint, programId, address, () =>
      callback().catch(remapErrorsWithRetry(callback, retryPolicy)),
    );
  };

  return {
    getBalance: (address: string) =>
      rpc
        .getBalance(toAddress(address), { commitment: DEFAULT_COMMITMENT })
        .send()
        .then(({ value }) => Number(value))
        .catch(remapErrors),

    getLatestBlockhash: (commitment: Commitment = DEFAULT_COMMITMENT) =>
      rpc
        .getLatestBlockhash({ commitment })
        .send()
        .then(({ value }) => ({
          blockhash: value.blockhash,
          lastValidBlockHeight: Number(value.lastValidBlockHeight),
        }))
        .catch(remapErrors),

    getLatestBlockhashAndContext: (commitment: Commitment = DEFAULT_COMMITMENT) =>
      rpc
        .getLatestBlockhash({ commitment })
        .send()
        .then(({ context, value }) => ({
          context: { slot: Number(context.slot) },
          value: {
            blockhash: value.blockhash,
            lastValidBlockHeight: Number(value.lastValidBlockHeight),
          },
        }))
        .catch(remapErrors),

    getBlockTime: (slot: number) =>
      rpc
        .getBlockTime(BigInt(slot))
        .send()
        .then(blockTime => (blockTime === null ? null : Number(blockTime)))
        .catch(remapErrors),

    isBlockhashValid: (blockhash: string, commitment: Commitment) =>
      rpc
        .isBlockhashValid(toBlockhash(blockhash), { commitment })
        .send()
        .then(({ value }) => value)
        .catch(remapErrors),

    getFeeForMessage: (message: ReadonlyUint8Array) =>
      rpc
        .getFeeForMessage(
          Buffer.from(message).toString("base64") as TransactionMessageBytesBase64,
          { commitment: DEFAULT_COMMITMENT },
        )
        .send()
        .then(({ value }) => (value === null ? null : Number(value)))
        .catch(remapErrors),

    getParsedTokenAccountsByOwner: (address: string) =>
      getTokenAccountsByOwner(address, TOKEN_PROGRAM_ADDRESS),

    getParsedToken2022AccountsByOwner: (address: string) =>
      getTokenAccountsByOwner(address, TOKEN_2022_PROGRAM_ADDRESS),

    getStakeAccountsByWithdrawAuth: (authAddr: string) => {
      const callback = () =>
        programAccounts.getParsedProgramAccounts(STAKE_PROGRAM_ADDRESS, {
          filters: [
            {
              memcmp: {
                offset: 44,
                bytes: authAddr,
              },
            },
          ],
        });
      return callback().catch(remapErrorsWithRetry(callback, retryPolicy));
    },

    getInflationReward: (addresses: string[]) =>
      rpc
        .getInflationReward(
          addresses.map(account => toAddress(account)),
          { commitment: DEFAULT_COMMITMENT },
        )
        .send()
        .then(rewards =>
          rewards.map(reward =>
            reward === null
              ? null
              : {
                  amount: Number(reward.amount),
                  commission: reward.commission,
                  effectiveSlot: Number(reward.effectiveSlot),
                  epoch: Number(reward.epoch),
                  postBalance: Number(reward.postBalance),
                },
          ),
        )
        .catch(remapErrors),

    getVoteAccounts: () =>
      rpc
        .getVoteAccounts({ commitment: DEFAULT_COMMITMENT })
        .send()
        .then(({ current }) => ({
          current: current.map(({ activatedStake, commission, votePubkey }) => ({
            activatedStake: Number(activatedStake),
            commission,
            votePubkey,
          })),
        }))
        .catch(remapErrors),

    getSignaturesForAddress: (address: string, opts?: SignaturesOptions) => {
      const callback = (): Promise<SignatureInfo[]> =>
        rpc
          .getSignaturesForAddress(toAddress(address), {
            commitment: "confirmed",
            ...(opts?.limit !== undefined ? { limit: opts.limit } : {}),
            ...(opts?.before ? { before: opts.before as Signature } : {}),
            ...(opts?.until ? { until: opts.until as Signature } : {}),
            ...(opts?.minContextSlot !== undefined
              ? { minContextSlot: BigInt(opts.minContextSlot) }
              : {}),
          })
          .send()
          .then(signatures =>
            signatures.map(({ blockTime, confirmationStatus, err, memo, signature, slot }) => ({
              signature,
              slot: Number(slot),
              err: bigIntsToNumbers(err),
              memo,
              blockTime: blockTime === null ? null : Number(blockTime),
              ...(confirmationStatus ? { confirmationStatus } : {}),
            })),
          )
          .catch(err => {
            if (
              isSolanaError(err, SOLANA_ERROR__JSON_RPC__SERVER_ERROR_FILTER_TRANSACTION_NOT_FOUND)
            ) {
              return [];
            }
            throw err;
          });
      return callback().catch(remapErrorsWithRetry(callback, retryPolicy));
    },

    getSignaturesForAddressBatch: (
      requests: Array<{ address: string; opts?: SignaturesOptions }>,
    ) => {
      if (requests.length === 0) return Promise.resolve([]);

      const callback = async (): Promise<SignatureInfo[][]> => {
        const body = requests.map(({ address, opts }, index) => ({
          jsonrpc: "2.0",
          id: String(index),
          method: "getSignaturesForAddress",
          params: [address, { ...opts, commitment: "confirmed" }],
        }));
        logger?.(config.endpoint, { method: "POST", body: JSON.stringify(body) });

        const response: unknown = await kyNoTimeout.post(config.endpoint, { json: body }).json();
        // Anything but an array is a batch-level failure, not a set of empty histories.
        if (!Array.isArray(response)) {
          throw new Error(
            `getSignaturesForAddress batch failed: ${JSON.stringify(response).slice(0, 200)}`,
          );
        }

        const byIndex: SignatureInfo[][] = requests.map(() => []);
        for (const entry of response) {
          if (!entry || typeof entry !== "object") continue;
          const { id, result, error } = entry as {
            id?: string;
            result?: SignatureInfo[];
            error?: unknown;
          };
          const index = Number(id);
          if (!Number.isInteger(index) || index < 0 || index >= requests.length) continue;
          if (error) {
            const code = (error as { code?: number }).code;
            if (code === JSON_RPC_SERVER_ERROR_FILTER_TRANSACTION_NOT_FOUND) continue;
            throw new Error(
              `getSignaturesForAddress failed for ${requests[index].address}: ${JSON.stringify(error).slice(0, 200)}`,
            );
          }
          if (Array.isArray(result)) byIndex[index] = result;
        }
        return byIndex;
      };
      return callback().catch(remapErrorsWithRetry(callback, retryPolicy));
    },

    getParsedTransactions: (signatures: string[]) => {
      if (signatures.length === 0) return Promise.resolve([]);

      const read = async (): Promise<Array<ParsedTransaction | null>> => {
        const body = signatures.map((signature, index) => ({
          jsonrpc: "2.0",
          id: String(index),
          method: "getTransaction",
          params: [
            signature,
            { encoding: "jsonParsed", commitment: "confirmed", maxSupportedTransactionVersion: 1 },
          ],
        }));
        logger?.(config.endpoint, { method: "POST", body: JSON.stringify(body) });

        const response: unknown = await kyNoTimeout.post(config.endpoint, { json: body }).json();
        if (!Array.isArray(response)) {
          throw new TypeError(
            `getTransaction batch failed: ${JSON.stringify(response).slice(0, 200)}`,
          );
        }

        const byIndex = new Map<number, ParsedTransaction | null>();
        for (const entry of response) {
          if (!entry || typeof entry !== "object") continue;
          const { id, error } = entry as { id?: string; error?: unknown };
          const index = Number(id);
          if (!Number.isInteger(index) || index < 0 || index >= signatures.length) continue;
          if (error) {
            throw new Error(
              `getTransaction failed for ${signatures[index]}: ${JSON.stringify(error).slice(0, 200)}`,
            );
          }
          if (!("result" in entry)) continue;
          byIndex.set(index, (entry as { result: ParsedTransaction | null }).result);
        }

        const missing = signatures.filter((_, index) => !byIndex.has(index));
        if (missing.length > 0) {
          throw new Error(`getTransaction batch missing responses for ${missing.join(", ")}`);
        }
        return signatures.map((_, index) => byIndex.get(index) ?? null);
      };
      return read().catch(remapErrors);
    },

    getAccountInfo: (address: string) =>
      rpc
        .getAccountInfo(toAddress(address), {
          commitment: DEFAULT_COMMITMENT,
          encoding: "jsonParsed",
        })
        .send()
        .then(({ value }) => (value === null ? null : toChainAccount(value)))
        .catch(remapErrors),

    getAccountBytes: (address: string) =>
      rpc
        .getAccountInfo(toAddress(address), { commitment: DEFAULT_COMMITMENT, encoding: "base64" })
        .send()
        .then(({ value }) =>
          value === null ? null : new Uint8Array(Buffer.from(value.data[0], "base64")),
        )
        .catch(remapErrors),

    resolveTransferHookAccounts: ({ hookProgram, ...accounts }) =>
      resolveExtraAccountMetasForExecute({
        rpc,
        transferHookProgramAddress: hookProgram,
        ...accounts,
      }).catch(remapErrors),

    getMultipleAccounts: (addresses: string[]) =>
      rpc
        .getMultipleAccounts(
          addresses.map(account => toAddress(account)),
          {
            commitment: DEFAULT_COMMITMENT,
            encoding: "jsonParsed",
          },
        )
        .send()
        .then(({ value }) =>
          value.map(account => (account === null ? null : toChainAccount(account))),
        )
        .catch(remapErrors),

    simulateTransaction: (transaction: Uint8Array, options: SimulationOptions) =>
      simulateTransaction(transaction, options).catch(remapErrors),

    sendRawTransaction: (buffer: Buffer, recentBlockhash?: BlockhashWithExpiryBlockHeight) => {
      const sent = (async () => {
        const signature: string = await rpc
          .sendTransaction(buffer.toString("base64") as Base64EncodedWireTransaction, {
            encoding: "base64",
            preflightCommitment: DEFAULT_COMMITMENT,
          })
          .send()
          .catch((error: unknown) => {
            if (
              isSolanaError(
                error,
                SOLANA_ERROR__JSON_RPC__SERVER_ERROR_SEND_TRANSACTION_PREFLIGHT_FAILURE,
              )
            ) {
              throw new NetworkError(
                describeError(error),
                { logs: error.context.logs ?? undefined },
                { cause: error },
              );
            }
            throw error;
          });

        const lastValidBlockHeight =
          recentBlockhash === undefined
            ? await rpc
                .getLatestBlockhash({ commitment: DEFAULT_COMMITMENT })
                .send()
                .then(({ value }) => Number(value.lastValidBlockHeight))
            : recentBlockhash.lastValidBlockHeight;

        await waitForConfirmation({
          rpc,
          subscriptions: createKitRpcSubscriptions(config.endpoint),
          signature,
          lastValidBlockHeight,
        });
        return signature;
      })().catch(remapErrors);
      // Whatever the outcome, the transaction may have opened or closed a token account.
      void sent.then(clearSharedTokenAccounts, clearSharedTokenAccounts);
      return sent;
    },

    findAssocTokenAccAddress: (owner: string, mint: string, program: SolanaTokenProgram) =>
      Promise.resolve()
        .then(() => findAssociatedTokenAccountAddress({ owner, mint, program }))
        .catch(remapErrors),

    getAssocTokenAccMinNativeBalance: () => getMinimumBalanceForRentExemption(getTokenSize()),

    getMinimumBalanceForRentExemption,

    getStakeMinimumDelegation: () =>
      rpc
        .getStakeMinimumDelegation({ commitment: DEFAULT_COMMITMENT })
        .send()
        .then(({ value }) => Number(value))
        .catch(remapErrors),

    getEpochInfo: () =>
      rpc
        .getEpochInfo({ commitment: DEFAULT_COMMITMENT })
        .send()
        .then(info => ({
          epoch: Number(info.epoch),
          slotIndex: Number(info.slotIndex),
          slotsInEpoch: Number(info.slotsInEpoch),
          absoluteSlot: Number(info.absoluteSlot),
          blockHeight: Number(info.blockHeight),
          ...(info.transactionCount === null
            ? {}
            : { transactionCount: Number(info.transactionCount) }),
        }))
        .catch(remapErrors),

    getRecentPrioritizationFees: (accounts: string[]) =>
      rpc
        .getRecentPrioritizationFees(accounts.map(account => toAddress(account)))
        .send()
        .then(fees =>
          fees.map(({ slot, prioritizationFee }) => ({
            slot: Number(slot),
            prioritizationFee: Number(prioritizationFee),
          })),
        )
        .catch(remapErrors),

    getSimulationComputeUnits: async (instructions, payer) => {
      // https://solana.com/developers/guides/advanced/how-to-request-optimal-compute
      const testInstructions = [
        // Set an arbitrarily high number in simulation
        // so we can be sure the transaction will succeed
        // and get the real compute units used
        getSetComputeUnitLimitInstruction({ units: 1_400_000 }),
        // The signed transaction always carries a price instruction, which consumes compute units
        // too. A zero price measures it without charging a priority fee on the 1.4M limit above.
        getSetComputeUnitPriceInstruction({ microLamports: 0 }),
        ...instructions,
      ];
      const testTransaction = serializeTransaction(
        compileUnsignedTransaction({
          instructions: testInstructions,
          payer,
          // RecentBlockhash can by any public key during simulation
          // since 'replaceRecentBlockhash' is set to 'true' below
          blockhash: SYSTEM_PROGRAM_ADDRESS,
        }),
      );
      const rpcResponse = await simulateTransaction(testTransaction, {
        replaceRecentBlockhash: true,
        sigVerify: false,
      }).catch(remapErrors);
      return rpcResponse.value.err ? null : rpcResponse.value.unitsConsumed || null;
    },

    config,
  };
}
