import { ZCASH_PRIVATE_OPERATION_EXTRA_KEYS } from "@ledgerhq/coin-zcash/logic/reconcileOperations";
import type { OperationWithMetadata, PrivateOperationMetadata } from "LLM/utils/familyAccountSlots";

const isIncoming = (operation: OperationWithMetadata) => operation.type.endsWith("IN");

/** The operation, with the private extra the other copy has and it lacks */
const withPrivateExtra = <T extends OperationWithMetadata>(operation: T, source: T): T => {
  const sourceExtra = (source.extra ?? {}) as Record<string, unknown>;
  const extra = (operation.extra ?? {}) as Record<string, unknown>;
  const missing = ZCASH_PRIVATE_OPERATION_EXTRA_KEYS.filter(
    key => sourceExtra[key] !== undefined && extra[key] === undefined,
  );
  return missing.length === 0
    ? operation
    : {
        ...operation,
        extra: { ...extra, ...Object.fromEntries(missing.map(key => [key, sourceExtra[key]])) },
      };
};

/**
 * A transparent sync recreates a shielding send from public data only: it loses the private extra
 * and lists the transparent change address instead of the shielded recipient.
 */
const zcashPrivateOperationMetadata: PrivateOperationMetadata = {
  fromStored: (saved, stored) => {
    const withExtra = withPrivateExtra(saved, stored);
    if (withExtra === saved || isIncoming(saved) || !stored.recipients?.length) {
      return withExtra;
    }
    return { ...withExtra, recipients: stored.recipients };
  },
  fromPending: (confirmed, pending) => {
    if (isIncoming(confirmed)) {
      return confirmed;
    }
    const withExtra = withPrivateExtra(confirmed, pending);
    return pending.recipients?.length
      ? { ...withExtra, recipients: pending.recipients }
      : withExtra;
  },
};

export default zcashPrivateOperationMetadata;
