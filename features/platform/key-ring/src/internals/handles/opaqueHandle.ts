import { hasOwnKey } from "./hasOwnKey";

/** A handle that stands for internal parts the caller never reads: a kind and a debug id. */
type OpaqueHandle<Kind extends string> = Readonly<{ kind: Kind }>;

/** Makes the handles of one kind and reads them back; what they stand for never leaves this closure. */
export type OpaqueHandleKind<Kind extends string, Parts> = Readonly<{
  /** A new handle for `parts`. Each one gets the next `handleId` of its kind, for debugging only. */
  wrap: (parts: Parts) => OpaqueHandle<Kind>;
  /** What `handle` stands for. Throws, naming the kind and the id, on a handle this kind did not make. */
  unwrap: (handle: OpaqueHandle<Kind>) => Parts;
  /** Whether `value` is a handle of this kind: only the handles `wrap` made are. */
  is: (value: unknown) => value is OpaqueHandle<Kind>;
}>;

/** The handles of `kind`: frozen `{ kind, handleId }` tokens, the parts kept in a WeakMap. */
export function createOpaqueHandleKind<Kind extends string, Parts>(
  kind: Kind,
): OpaqueHandleKind<Kind, Parts> {
  const partsByHandle = new WeakMap<object, Parts>();
  let lastHandleId = 0;
  return {
    wrap(parts) {
      lastHandleId += 1;
      const handle: OpaqueHandle<Kind> = Object.freeze({ kind, handleId: lastHandleId });
      partsByHandle.set(handle, parts);
      return handle;
    },
    unwrap(handle) {
      const parts = partsByHandle.get(handle);
      if (parts === undefined) throw new Error(`Unknown ${kind} ${describeHandle(handle)}`);
      return parts;
    },
    is(value): value is OpaqueHandle<Kind> {
      return typeof value === "object" && value !== null && partsByHandle.has(value);
    },
  };
}

function describeHandle(value: unknown): string {
  return hasOwnKey(value, "handleId") && typeof value.handleId === "number"
    ? `#${value.handleId}`
    : "(not a handle)";
}
