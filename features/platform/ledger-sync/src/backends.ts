import { LedgerSyncBackendsSchema } from "./internals/backends";

/** The base URLs of the key ring and Cloud Sync backends this session talks to. */
export type LedgerSyncBackends = Readonly<{
  keyRingApiBaseUrl: string;
  cloudSyncApiBaseUrl: string;
}>;

/** This package's slice of the thunk `extraArgument`. */
export type LedgerSyncBackendsExtra = Readonly<{ ledgerSyncBackends: LedgerSyncBackends }>;

/**
 * Validates the backends of the app configuration and returns this package's slice of the thunk
 * `extraArgument`, which `useLedgerSyncBackends` reads. Throws a `ZodError` on a relative URL or a
 * protocol other than HTTP and HTTPS.
 *
 * @example
 * ```ts
 * thunk: {
 *   extraArgument: {
 *     ...ledgerSyncBackendsExtra({
 *       keyRingApiBaseUrl: appConfig.trustchainApiBaseUrl,
 *       cloudSyncApiBaseUrl: appConfig.cloudSyncApiBaseUrl,
 *     }),
 *   },
 * },
 * ```
 */
export function ledgerSyncBackendsExtra(backends: LedgerSyncBackends): LedgerSyncBackendsExtra {
  return { ledgerSyncBackends: LedgerSyncBackendsSchema.parse(backends) };
}
