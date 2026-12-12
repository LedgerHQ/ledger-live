/**
 * The members query ran without a member key, so it resolved no members: only a manual `refetch`
 * runs it then. Its message is the one the former query library gave a query that resolved nothing; recognize
 * it by its `name`.
 */
export class LedgerSyncMembersUnresolvedError extends Error {
  override name = "LedgerSyncMembersUnresolvedError";
  constructor(queryKey: readonly unknown[]) {
    super(`${hashQueryKey(queryKey)} data is undefined`);
  }
}

// The key as that library printed it: JSON, with the keys of plain objects sorted.
function hashQueryKey(queryKey: readonly unknown[]): string {
  return JSON.stringify(queryKey, (_, value: unknown) =>
    isPlainObject(value)
      ? Object.fromEntries(
          Object.keys(value)
            .sort(compareCodeUnits)
            .map(key => [key, value[key]]),
        )
      : value,
  );
}

// UTF-16 code unit order, as that library sorted: not locale dependent.
function compareCodeUnits(left: string, right: string): number {
  if (left < right) return -1;
  return left > right ? 1 : 0;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === null || prototype === Object.prototype;
}

/** The store has no valid Ledger Sync backends: its thunk `extraArgument` lacks `ledgerSyncBackendsExtra(...)`. */
export class LedgerSyncBackendsMissingError extends Error {
  override name = "LedgerSyncBackendsMissingError";
  constructor(options?: ErrorOptions) {
    super(
      "No valid Ledger Sync backends in the thunk extraArgument: spread `ledgerSyncBackendsExtra(...)` into it",
      options,
    );
  }
}
