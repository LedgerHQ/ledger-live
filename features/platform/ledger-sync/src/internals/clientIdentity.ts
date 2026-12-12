import { z } from "zod";

const LedgerSyncClientIdSchema = z.number().brand<"LedgerSyncClientId">();

/** The identity of a client object, see {@link clientIdentityOf}. */
export type LedgerSyncClientId = z.infer<typeof LedgerSyncClientIdSchema>;

/**
 * A number for each client object, as long as it lives. It tells a client rebuilt after an
 * environment change from the one it replaces, in a cache key that cannot hold the client itself.
 */
export function clientIdentityOf(client: object): LedgerSyncClientId {
  const known = identities.get(client);
  if (known !== undefined) return known;
  lastIdentity += 1;
  const identity = LedgerSyncClientIdSchema.parse(lastIdentity);
  identities.set(client, identity);
  return identity;
}

const identities = new WeakMap<object, LedgerSyncClientId>();
let lastIdentity = 0;
