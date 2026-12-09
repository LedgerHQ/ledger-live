import { ZCASH_SHIELDED_TX_TYPES } from "../network/types";
import type { ZcashOperationExtra } from "../types";

export const ZCASH_PRIVATE_OPERATION_EXTRA_KEYS = [
  "memo",
  "zcashPrivate",
  "zcashShielded",
  "shieldedNullifiers",
] as const satisfies ReadonlyArray<keyof ZcashOperationExtra>;

export type ReconcilableOperation = {
  hash: string;
  type: string;
  recipients?: string[];
  extra?: unknown;
};

const ZCASH_SHIELDED_TX_TYPE_SET: ReadonlySet<string> = new Set(ZCASH_SHIELDED_TX_TYPES);

export const isShieldedOperation = (op: Pick<ReconcilableOperation, "type">): boolean =>
  ZCASH_SHIELDED_TX_TYPE_SET.has(op.type);

const legKey = (op: Pick<ReconcilableOperation, "hash" | "type">): string =>
  `${op.hash}-${op.type.endsWith("IN") ? "IN" : "OUT"}`;

const withSupersededPrivateMetadata = <T extends ReconcilableOperation>(
  transparent: T,
  shielded: T,
): T => {
  const shieldedExtra = (shielded.extra ?? {}) as Record<string, unknown>;
  const transparentExtra = (transparent.extra ?? {}) as Record<string, unknown>;
  const missingExtra = ZCASH_PRIVATE_OPERATION_EXTRA_KEYS.filter(
    key => shieldedExtra[key] !== undefined && transparentExtra[key] === undefined,
  );
  const preserveRecipients =
    !transparent.type.endsWith("IN") && Boolean(shielded.recipients?.length);

  if (missingExtra.length === 0 && !preserveRecipients) {
    return transparent;
  }

  return {
    ...transparent,
    ...(missingExtra.length > 0 && {
      extra: {
        ...transparentExtra,
        ...Object.fromEntries(missingExtra.map(key => [key, shieldedExtra[key]])),
      },
    }),
    ...(preserveRecipients && { recipients: shielded.recipients }),
  };
};

/**
 * Reconciles transparent and shielded operations for cross-pool transactions.
 * Same-hash, same-direction pairs represent one payment seen by both pools: the transparent
 * operation survives and inherits missing private metadata and outgoing recipients from the
 * superseded shielded twin. Opposite-direction pairs (self-transfers) are both kept.
 */
export const reconcileOperations = <T extends ReconcilableOperation>(operations: T[]): T[] => {
  const transparentLegKeys = new Set<string>();
  for (const op of operations) {
    if (!isShieldedOperation(op)) {
      transparentLegKeys.add(legKey(op));
    }
  }

  const supersededByLeg = new Map<string, T>();
  for (const op of operations) {
    if (isShieldedOperation(op)) {
      const key = legKey(op);
      if (transparentLegKeys.has(key)) {
        supersededByLeg.set(key, op);
      }
    }
  }

  if (supersededByLeg.size === 0) {
    return operations;
  }

  return operations.flatMap(op => {
    const key = legKey(op);
    if (isShieldedOperation(op)) {
      return transparentLegKeys.has(key) ? [] : [op];
    }
    const superseded = supersededByLeg.get(key);
    return [superseded ? withSupersededPrivateMetadata(op, superseded) : op];
  });
};
