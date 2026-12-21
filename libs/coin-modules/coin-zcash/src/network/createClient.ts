import { Observable } from "rxjs";
import { log } from "@ledgerhq/logs";
import { ZCASH_LOG_TYPE } from "../constants";
import type {
  ShieldedSyncResult,
  ShieldedSyncResultRaw,
  SyncEstimatedTime,
  SyncShieldedArgs,
  ZCashClient,
  ZCashClientArgs,
  BuildTransactionArgs,
  BuildTransactionResult,
  BuildIronwoodTransactionArgs,
  BuildIronwoodTransactionResult,
  FinalizeTransactionArgs,
  FinalizeTransactionResult,
  TransactionDetailsRequest,
  TransactionDetailsResult,
} from "./types";
import type { StartSyncJobArgs } from "./engine";

type NativeStreamHandle = { cancel: () => void };

export type ZCashClientDeps = {
  getChainTipJob: (grpcUrl: string) => Promise<number>;
  findBlockHeightJob: (grpcUrl: string, timestamp: number) => Promise<number>;
  validateStartSyncArgs: (args: SyncShieldedArgs) => string | null;
  startSyncJob: (
    args: StartSyncJobArgs,
    onChunk: (chunk: ShieldedSyncResultRaw) => void,
    hooks: {
      isCancelled: () => boolean;
      onActiveStream?: (stream: NativeStreamHandle | null) => void;
    },
  ) => Promise<void>;
  rehydrateSyncResult: (raw: ShieldedSyncResultRaw) => ShieldedSyncResult;
  createSyncTimeEstimator: (totalBlocks: number) => (processedBlocks: number) => SyncEstimatedTime;
  buildTransactionJob?: (
    args: Omit<BuildTransactionArgs, "requestId">,
  ) => Promise<BuildTransactionResult>;
  buildIronwoodTransactionJob?: (
    args: Omit<BuildIronwoodTransactionArgs, "requestId">,
  ) => Promise<BuildIronwoodTransactionResult>;
  finalizeTransactionJob?: (
    args: Omit<FinalizeTransactionArgs, "requestId">,
  ) => Promise<FinalizeTransactionResult>;
  broadcastTransactionJob?: (grpcUrl: string, txHex: string) => Promise<string>;
  transactionDetailsJob?: (
    grpcUrl: string,
    requests: TransactionDetailsRequest[],
    network: string,
    ufvk?: string,
  ) => Promise<TransactionDetailsResult[]>;
  deriveShieldedAddress: (ufvk: string) => Promise<string>;
  shieldedBatchSize?: number;
};

// ── DI factory (for tests) ──────────────────────────────────────────────

export function createZCashClientWith(deps: ZCashClientDeps, args: ZCashClientArgs): ZCashClient {
  const grpcUrl = args.grpcUrl;
  const network = args.network ?? "mainnet";

  // Capture optional jobs as consts so their presence narrows inside closures.
  // When a job is absent (e.g. the React Native client) we omit the corresponding client
  // method entirely rather than defining one that throws, so capability checks
  // like `if (!client.buildTransaction)` behave consistently across environments.
  const {
    buildTransactionJob,
    buildIronwoodTransactionJob,
    finalizeTransactionJob,
    broadcastTransactionJob,
    transactionDetailsJob,
  } = deps;

  return {
    grpcUrl,
    network,
    ...(deps.shieldedBatchSize !== undefined && { shieldedBatchSize: deps.shieldedBatchSize }),

    getChainTip(): Promise<number> {
      return deps.getChainTipJob(grpcUrl);
    },

    findBlockHeight(timestamp: number): Promise<number> {
      return deps.findBlockHeightJob(grpcUrl, timestamp);
    },

    async estimatedSyncTime(
      totalBlocks: number,
    ): Promise<(processedBlocks: number) => SyncEstimatedTime> {
      return deps.createSyncTimeEstimator(totalBlocks);
    },

    ...(buildTransactionJob && {
      buildTransaction: (
        args: Omit<BuildTransactionArgs, "requestId">,
      ): Promise<BuildTransactionResult> => buildTransactionJob(args),
    }),

    ...(buildIronwoodTransactionJob && {
      buildIronwoodTransaction: (
        args: Omit<BuildIronwoodTransactionArgs, "requestId">,
      ): Promise<BuildIronwoodTransactionResult> => buildIronwoodTransactionJob(args),
    }),

    ...(finalizeTransactionJob && {
      finalizeTransaction: (
        args: Omit<FinalizeTransactionArgs, "requestId">,
      ): Promise<FinalizeTransactionResult> => finalizeTransactionJob(args),
    }),

    ...(broadcastTransactionJob && {
      broadcastTransaction: (grpcUrl: string, txHex: string): Promise<string> =>
        broadcastTransactionJob(grpcUrl, txHex),
    }),

    ...(transactionDetailsJob && {
      transactionDetails: (
        requests: TransactionDetailsRequest[],
        ufvk?: string,
      ): Promise<TransactionDetailsResult[]> =>
        transactionDetailsJob(grpcUrl, requests, network, ufvk),
    }),

    deriveShieldedAddress(ufvk: string): Promise<string> {
      return deps.deriveShieldedAddress(ufvk);
    },

    syncShielded(syncArgs: SyncShieldedArgs): Observable<ShieldedSyncResult> {
      return new Observable<ShieldedSyncResult>(subscriber => {
        const validationError = deps.validateStartSyncArgs(syncArgs);
        if (validationError) {
          // Wrapped: the validator reports a plain message, while every consumer
          // of this stream reads `name` / stack off an Error.
          subscriber.error(new Error(validationError));
          return;
        }

        let cancelled = false;
        let activeStream: NativeStreamHandle | null = null;
        const isCancelled = () => cancelled || subscriber.closed;

        const jobArgs: StartSyncJobArgs = {
          grpcUrl,
          network,
          viewingKey: syncArgs.viewingKey,
          startBlockHeight: syncArgs.startBlockHeight,
          maxBatchSize: syncArgs.maxBatchSize,
          ...(syncArgs.knownNullifiers &&
            syncArgs.knownNullifiers.length > 0 && {
              knownNullifiers: syncArgs.knownNullifiers,
            }),
        };

        deps
          .startSyncJob(
            jobArgs,
            chunk => {
              if (isCancelled()) return;
              subscriber.next(deps.rehydrateSyncResult(chunk));
            },
            {
              isCancelled,
              onActiveStream: stream => {
                activeStream = stream;
              },
            },
          )
          .then(() => {
            if (!isCancelled()) subscriber.complete();
          })
          .catch(err => subscriber.error(err));

        return () => {
          cancelled = true;
          if (activeStream) {
            log(ZCASH_LOG_TYPE, "teardown -- cancelling active native stream");
            try {
              activeStream.cancel();
            } catch (err) {
              log(ZCASH_LOG_TYPE, "teardown -- stream.cancel() threw", { err: String(err) });
            }
            activeStream = null;
          }
        };
      });
    },
  };
}
