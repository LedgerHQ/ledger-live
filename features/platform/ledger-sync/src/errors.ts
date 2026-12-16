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

/**
 * The Cloud Sync data was deleted, but this instance could not leave the key tree: the backup is
 * half deleted. `destroy` again resumes at the key tree without deleting the Cloud Sync data a
 * second time. The failure of the key ring is its `cause`.
 */
export class LedgerSyncDestroyPartialError extends Error {
  override name = "LedgerSyncDestroyPartialError";
  readonly cloudSyncDeleted = true;
  constructor(cause: unknown) {
    super("The Cloud Sync data was deleted, but this instance could not leave the key tree", {
      cause,
    });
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
