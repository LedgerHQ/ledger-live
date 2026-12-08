import type { KeyRingMemberKeyRecord } from "@domain/entity-key-ring";
import { initMemberCredentials } from "@ledgerhq/ledger-key-ring-protocol/utils";

/**
 * A new member key, generated in software the way Ledger Sync v1 always did. Synchronous, so a
 * boot import or a reset stores the new key in the same dispatch as before. The key sits in the
 * `trustchain` slice: nothing here stores it.
 */
export function generateV1MemberKey(): KeyRingMemberKeyRecord {
  return initMemberCredentials();
}
