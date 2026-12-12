import { z } from "zod";
import { LedgerSyncBackendsMissingError } from "../errors";
import type { LedgerSyncBackends } from "../backends";

/** The base URLs of the key ring and Cloud Sync backends: absolute, over HTTP or HTTPS. */
export const LedgerSyncBackendsSchema = z.object({
  keyRingApiBaseUrl: z.url({ protocol: /^https?$/ }),
  cloudSyncApiBaseUrl: z.url({ protocol: /^https?$/ }),
});

const LedgerSyncBackendsExtraSchema = z.object({ ledgerSyncBackends: LedgerSyncBackendsSchema });

/** The backends of a thunk `extraArgument`. Throws `LedgerSyncBackendsMissingError` when it holds none, or invalid ones. */
export function ledgerSyncBackendsOf(extra: unknown): LedgerSyncBackends {
  const parsed = LedgerSyncBackendsExtraSchema.safeParse(extra);
  if (!parsed.success) throw new LedgerSyncBackendsMissingError({ cause: parsed.error });
  return parsed.data.ledgerSyncBackends;
}
