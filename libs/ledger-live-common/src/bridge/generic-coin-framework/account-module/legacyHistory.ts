import type { AccountOperation, HistoryStore } from "@ledgerhq/account-module-framework";
import type { Account, Operation } from "@ledgerhq/types-live";

/** Persisted under `extra.accountModule` of each row, hence the short keys. */
export type ModuleOperationRef = {
  /** Module id, with the hash and the account address each replaced by one sign. */
  c?: string;
  /** Module id as is, when it already holds one of these signs. */
  i?: string;
  /** The account paid the fee. */
  p?: 1;
  /** Sequence number the account used. */
  s?: string;
  /** Owner of the sequence. */
  o?: string;
  /** Module type, when the row's differs. */
  t?: string;
  /** Pending, and not sent from this app. */
  n?: 1;
  /** Pending send of a UTXO account: it can be replaced. */
  r?: 1;
  /** Pending send of a UTXO account: its change address, and the index of it. */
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

const sameAddress = (a: string | undefined, b: string) => a?.toLowerCase() === b.toLowerCase();

function sequenceString(value: unknown): string | undefined {
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "number" && Number.isSafeInteger(value)) return value.toString();
  if (typeof value === "string" && /^\d+$/.test(value)) return value;
  return undefined;
}

function pendingUtxoRef({
  block,
  details,
}: AccountOperation): Pick<ModuleOperationRef, "r" | "ca" | "ci"> {
  if (block !== null || !details) return {};
  const { replaceable, changeAddress, changeIndex } = details;
  return {
    ...(replaceable === true ? { r: 1 as const } : {}),
    ...(typeof changeAddress === "string" ? { ca: changeAddress } : {}),
    ...(typeof changeIndex === "number" ? { ci: changeIndex } : {}),
  };
}

export function moduleOperationRef(
  op: AccountOperation,
  address: string,
  rowType: string,
): ModuleOperationRef {
  const payer = sameAddress(op.feesPayer, address);
  const owner = op.details?.sequenceOwner;
  const ownsSequence = typeof owner === "string" ? sameAddress(owner, address) : payer;
  const sequence = ownsSequence ? sequenceString(op.details?.sequence) : undefined;
  return {
    ...compactId(op.id, op.hash, address),
    ...(payer ? { p: 1 as const } : {}),
    ...(sequence !== undefined ? { s: sequence } : {}),
    ...(sequence !== undefined && typeof owner === "string" ? { o: ADDRESS } : {}),
    ...(op.type !== rowType ? { t: op.type } : {}),
    ...(op.block === null && op.optimistic !== true ? { n: 1 as const } : {}),
    ...pendingUtxoRef(op),
  };
}

/** The outpoints a UTXO operation spends, which the module reads back to detect a replacement. */
export function spentOutpointsOf(source: { inputs?: unknown } | undefined): string[] | undefined {
  const inputs = source?.inputs;
  return Array.isArray(inputs) && inputs.every(input => typeof input === "string")
    ? inputs
    : undefined;
}

type OperationRow = Pick<Operation, "hash"> & { extra?: unknown };

/** For a row built from another one: its reference keeps the type of the source operation. */
export function withSourceType<E>(extra: E, sourceType: string, rowType: string): E {
  const ref = moduleOperationRefOf({ hash: "", extra });
  if (!ref || ref.t !== undefined || sourceType === rowType) return extra;
  return { ...extra, accountModule: { ...ref, t: sourceType } };
}

export function moduleOperationRefOf(row: OperationRow): ModuleOperationRef | undefined {
  const ref = (row.extra as { accountModule?: unknown } | undefined)?.accountModule;
  return ref && typeof ref === "object" ? (ref as ModuleOperationRef) : undefined;
}

export function moduleOperationIdOf(row: OperationRow, address: string): string | undefined {
  const ref = moduleOperationRefOf(row);
  return ref ? expandId(ref, row.hash, address) : undefined;
}

/** False once another path wrote the newest transaction, or when the stored rows were dropped. */
export function isHistoryOfModule({
  operations,
  operationsCount,
}: Pick<Account, "operations" | "operationsCount">): boolean {
  if (!operations?.length) return !operationsCount;
  const newestHash = operations[0].hash;
  return operations.some(row => row.hash === newestHash && moduleOperationRefOf(row) !== undefined);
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
  const inputs = spentOutpointsOf(row.extra as { inputs?: unknown } | undefined);
  const sentFromHere = pending && ref.n !== 1;
  const sequence = ref.s ?? (sentFromHere ? row.transactionSequenceNumber?.toFixed() : undefined);
  const details = {
    ...(inputs ? { inputs } : {}),
    ...(sequence !== undefined ? { sequence } : {}),
    ...(ref.r ? { replaceable: true } : {}),
    ...(ref.ca !== undefined ? { changeAddress: ref.ca } : {}),
    ...(ref.ci !== undefined ? { changeIndex: ref.ci } : {}),
    ...(ref.o !== undefined ? { sequenceOwner: ref.o === ADDRESS ? address : ref.o } : {}),
  };
  return {
    id,
    hash: row.hash,
    type: ref.t ?? row.type,
    // The account module never reads amounts back from its history.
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
    ...(sentFromHere ? { optimistic: true } : {}),
    ...(Object.keys(details).length > 0 ? { details } : {}),
  };
}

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
  // Token rows first: a synthetic parent row carries the reference of its token row.
  for (const sub of account.subAccounts ?? []) add(sub.operations, false);
  for (const op of account.operations ?? []) add(op.internalOperations, false);
  add(account.operations, false);
  for (const sub of account.subAccounts ?? []) add(sub.pendingOperations, true);
  add(account.pendingOperations, true);
  // Sent before the currency was listed, or signed for a dApp: they use a sequence number too.
  for (const row of account.pendingOperations ?? []) {
    const id = `${row.hash}-${row.type}`;
    if (!moduleOperationRefOf(row) && !byId.has(id)) {
      byId.set(id, toModuleOperation(row, {}, id, address, true));
    }
  }
  return [...byId.values()];
}

export type HistoryChanges = {
  upserted: AccountOperation[];
  removed: string[];
};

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
