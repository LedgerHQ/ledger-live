import { KeyRingTreeIdSchema, type KeyRingTreeRecord } from "@domain/entity-key-ring";
import type { Trustchain } from "@ledgerhq/ledger-key-ring-protocol/types";

/**
 * The key tree record of a v1 trustchain. The trustchain is stored as the SDK made it, only its
 * root id gets the branded type of the slice, so the persisted JSON stays the one v1 wrote.
 */
export function treeRecordOfTrustchain(trustchain: Trustchain): KeyRingTreeRecord {
  return { ...trustchain, rootId: KeyRingTreeIdSchema.parse(trustchain.rootId) };
}
