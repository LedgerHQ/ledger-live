import type { AccountOperation, HistoryStore } from "@ledgerhq/account-module-framework";
import type { Account, Operation } from "@ledgerhq/types-live";

/**
 * What an operation row of a stored account keeps of the account module's operation, under
 * `extra.accountModule`: only what the module reads back and the row does not hold.
 * `c`: the module id, the transaction hash written `#` and the account address `@`; `i`: the id
 * as is, when it holds either sign. `p`: the account paid the fee. `s`: the sequence it took, and
 * `o` its owner. `t`: the module type, when the row's differs. `n`: pending and not sent from here
 * (read in the mempool). `r`: replaceable. `ca` and `ci`: the change address of a send and its index.
 * The outpoints a UTXO operation spends go to the row's own `extra.inputs`.
 */
export type ModuleOperationRef = {
  c?: string;
  i?: string;
  p?: 1;
  s?: string;
  o?: string;
  t?: string;
  n?: 1;
  r?: 1;
  ca?: string;
  ci?: number;
};

const HASH = "#";
const ADDRESS = "@";

function compactId(id: string, hash: string, address: string): Pick<ModuleOperationRef, "c" | "i"> {
  if (id.includes(HASH) || id.includes(ADDRESS)) return { i: id };
  let compact = hash ? id.replace(hash, HASH) : id;
  if (address) compact = compact.replace(address, ADDRESS);
  return { c: compact };
}

function expandId(ref: ModuleOperationRef, hash: string, address: string): string | undefined {
  if (ref.i !== undefined) return ref.i;
  if (ref.c === undefined) return undefined;
  return ref.c.replace(HASH, hash).replace(ADDRESS, address);
}

const sameAddress = (a: string | undefined, b: string) =>
  a !== undefined && a.toLowerCase() === b.toLowerCase();

function sequenceString(value: unknown): string | undefined {
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "number" && Number.isSafeInteger(value)) return value.toString();
  if (typeof value === "string" && /^\d+$/.test(value)) return value;
  return undefined;
}

/**
 * The reference an operation row keeps of `op`, an operation of the account at `address`. The
 * sequence is kept only when the account owns it: the module reads no other.
 */
export function moduleOperationRef(
  op: AccountOperation,
  address: string,
  rowType: string,
): ModuleOperationRef {
  const payer = sameAddress(op.feesPayer, address);
  const owner = op.details?.sequenceOwner;
  const ownsSequence = typeof owner === "string" ? sameAddress(owner, address) : payer;
  const sequence = ownsSequence ? sequenceString(op.details?.sequence) : undefined;
  const changeAddress = op.details?.changeAddress;
  const changeIndex = op.details?.changeIndex;
  return {
    ...compactId(op.id, op.hash, address),
    ...(payer ? { p: 1 as const } : {}),
    ...(sequence !== undefined ? { s: sequence } : {}),
    ...(sequence !== undefined && typeof owner === "string" ? { o: ADDRESS } : {}),
    ...(op.type !== rowType ? { t: op.type } : {}),
    ...(op.block === null && op.optimistic !== true ? { n: 1 as const } : {}),
    ...(op.details?.replaceable === true ? { r: 1 as const } : {}),
    ...(typeof changeAddress === "string" ? { ca: changeAddress } : {}),
    ...(typeof changeIndex === "number" ? { ci: changeIndex } : {}),
  };
}

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(item => typeof item === "string");

/** The outpoints a UTXO operation spends, kept in the row's `extra.inputs` as the bitcoin rows do. */
export function moduleInputsOf(op: AccountOperation): string[] | undefined {
  const inputs = op.details?.inputs;
  return isStringArray(inputs) ? inputs : undefined;
}

type OperationRow = Pick<Operation, "hash"> & { extra?: unknown };

/**
 * The `extra` of a row built from another row, a parent of a token or an internal operation: its
 * reference keeps the type of the operation it stands for.
 */
export function withSourceType<E>(extra: E, sourceType: string, rowType: string): E {
  const ref = moduleOperationRefOf({ hash: "", extra });
  if (!ref || ref.t !== undefined || sourceType === rowType) return extra;
  return { ...extra, accountModule: { ...ref, t: sourceType } };
}

export function moduleOperationRefOf(row: OperationRow): ModuleOperationRef | undefined {
  const ref = (row.extra as { accountModule?: unknown } | undefined)?.accountModule;
  return ref && typeof ref === "object" ? (ref as ModuleOperationRef) : undefined;
}

/** The module id an operation row stands for, if the account module wrote it. */
export function moduleOperationIdOf(row: OperationRow, address: string): string | undefined {
  const ref = moduleOperationRefOf(row);
  return ref ? expandId(ref, row.hash, address) : undefined;
}

function toModuleOperation(
  row: Operation,
  ref: ModuleOperationRef,
  id: string,
  address: string,
  pending: boolean,
): AccountOperation {
  const date = new Date(row.date);
  const inBlock = !pending && row.blockHeight !== null && row.blockHeight !== undefined;
  const inputs = (row.extra as { inputs?: unknown } | undefined)?.inputs;
  const details = {
    ...(ref.s !== undefined ? { sequence: ref.s } : {}),
    ...(ref.o !== undefined ? { sequenceOwner: ref.o === ADDRESS ? address : ref.o } : {}),
    ...(isStringArray(inputs) ? { inputs, replaceable: ref.r === 1 } : {}),
    ...(ref.ca !== undefined ? { changeAddress: ref.ca } : {}),
    ...(ref.ci !== undefined ? { changeIndex: ref.ci } : {}),
  };
  return {
    id,
    hash: row.hash,
    type: ref.t ?? row.type,
    // The account modules never read these back from their history.
    value: 0n,
    fee: 0n,
    asset: { type: "native" },
    senders: row.senders,
    recipients: row.recipients,
    ...(ref.p ? { feesPayer: address } : {}),
    block: inBlock
      ? { height: row.blockHeight as number, hash: row.blockHash ?? "", time: date }
      : null,
    date,
    failed: row.hasFailed === true,
    ...(pending && ref.n !== 1 ? { optimistic: true } : {}),
    ...(Object.keys(details).length > 0 ? { details } : {}),
  };
}

/**
 * The account module's history of a stored account, read from its operation rows: the parent rows
 * and their internal operations, the token rows and the pending ones. A row the module did not
 * write is left out.
 */
export function moduleHistoryOf(account: Account, address: string): AccountOperation[] {
  const byId = new Map<string, AccountOperation>();
  const add = (rows: readonly Operation[] | undefined, pending: boolean) => {
    for (const row of rows ?? []) {
      const ref = moduleOperationRefOf(row);
      const id = ref && expandId(ref, row.hash, address);
      if (ref && id !== undefined && !byId.has(id)) {
        byId.set(id, toModuleOperation(row, ref, id, address, pending));
      }
    }
  };
  // Token rows first: a synthetic parent row carries its token row's reference.
  for (const sub of account.subAccounts ?? []) add(sub.operations, false);
  for (const op of account.operations ?? []) add(op.internalOperations, false);
  add(account.operations, false);
  for (const sub of account.subAccounts ?? []) add(sub.pendingOperations, true);
  add(account.pendingOperations, true);
  return [...byId.values()];
}

export type HistoryChanges = {
  /** The last write of each operation the module upserted. */
  upserted: AccountOperation[];
  /** The ids it removed and did not write again. */
  removed: string[];
};

/** A history store that records what the module writes to it. */
export function withHistoryChanges(store: HistoryStore): {
  store: HistoryStore;
  changes: () => HistoryChanges;
} {
  const upserted = new Map<string, AccountOperation>();
  const removed = new Set<string>();
  return {
    store: {
      upsert: async operations => {
        await store.upsert(operations);
        for (const op of operations) {
          upserted.set(op.id, op);
          removed.delete(op.id);
        }
      },
      remove: async ids => {
        await store.remove(ids);
        for (const id of ids) {
          upserted.delete(id);
          removed.add(id);
        }
      },
      list: options => store.list(options),
    },
    changes: () => ({ upserted: [...upserted.values()], removed: [...removed] }),
  };
}
