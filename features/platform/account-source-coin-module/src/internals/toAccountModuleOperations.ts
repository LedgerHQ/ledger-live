import { AccountDataNotServedError } from "@domain/api-account-data";
import {
  AccountOperationSchema,
  type AccountOperation,
  type AccountOperationsPage,
  type OperationId,
} from "@domain/entity-account-operation";
import type { AccountOperation as ModuleAccountOperation } from "@ledgerhq/account-module-framework";
import type { AssetInfo, Page } from "@ledgerhq/coin-module-framework/api/types";

const NFT_TYPES: ReadonlySet<string> = new Set(["NFT_IN", "NFT_OUT"]);

const isNativeAsset = (asset: AssetInfo) => asset.type === "native";

const isParent = (op: ModuleAccountOperation) =>
  isNativeAsset(op.asset) && op.details?.internal !== true;

const ledgerTypeOf = (op: ModuleAccountOperation) =>
  typeof op.details?.ledgerOpType === "string" ? op.details.ledgerOpType : op.type;

const isListed = (op: ModuleAccountOperation) => {
  const ledgerType = ledgerTypeOf(op);
  return !NFT_TYPES.has(ledgerType) && !(op.failed && ledgerType === "IN");
};

const parseOp = (row: unknown) => {
  const parsed = AccountOperationSchema.safeParse(row);
  return parsed.success ? parsed.data : undefined;
};

function toOperationRow(
  op: ModuleAccountOperation,
  assetId: string,
  parentId?: OperationId,
): AccountOperation | undefined {
  return parseOp({
    id: `${assetId}-${op.id}`,
    hash: op.hash,
    type: op.type,
    assetId,
    value: (op.value > 0n ? op.value : 0n).toString(),
    fee: (op.fee > 0n ? op.fee : 0n).toString(),
    senders: op.senders.filter(Boolean),
    recipients: op.recipients.filter(Boolean),
    confirmed: op.block !== null && op.block.height > 0,
    date: Number.isNaN(op.date.getTime()) ? "" : op.date.toISOString(),
    hasFailed: op.failed,
    parentId,
  });
}

type Group = { date: string; confirmed: boolean; rows: AccountOperation[] };

const pendingThenNewestFirst = (a: Group, b: Group) => {
  if (a.confirmed !== b.confirmed) return a.confirmed ? 1 : -1;
  if (a.date === b.date) return 0;
  return a.date < b.date ? 1 : -1;
};

/** Maps `AccountModuleApi.listOperations` (pending included) to `AccountOperationsPage`. */
export async function toAccountOperationsPage(
  currencyId: string,
  page: Page<ModuleAccountOperation>,
  resolveTokenId: ((asset: AssetInfo) => Promise<string | undefined>) | undefined,
  blacklistedTokenIds: ReadonlySet<string>,
  filterAsset?: string,
): Promise<AccountOperationsPage> {
  const listedRaw = page.items.filter(isListed);
  if (!resolveTokenId && !listedRaw.every(op => isNativeAsset(op.asset))) {
    throw new AccountDataNotServedError(`No token resolver for ${currencyId} account module`);
  }

  const resolved = await Promise.all(
    listedRaw.map(async op => ({
      op,
      assetId: isNativeAsset(op.asset) ? currencyId : await resolveTokenId?.(op.asset),
    })),
  );

  const listed = resolved.filter(
    (entry): entry is { op: ModuleAccountOperation; assetId: string } =>
      entry.assetId !== undefined && !blacklistedTokenIds.has(entry.assetId),
  );

  const groups = new Map<string, Group>();
  for (const { op } of listed) {
    if (!groups.has(op.hash)) {
      groups.set(op.hash, {
        date: Number.isNaN(op.date.getTime()) ? "" : op.date.toISOString(),
        confirmed: op.block !== null && op.block.height > 0,
        rows: [],
      });
    }
  }

  const seen = new Set<string>();
  const parentIds = new Map<string, OperationId>();
  const push = (hash: string, row: AccountOperation | undefined) => {
    if (!row || seen.has(row.id)) return undefined;
    seen.add(row.id);
    groups.get(hash)?.rows.push(row);
    return row;
  };

  for (const { op, assetId } of listed) {
    if (isParent(op)) {
      const pushed = push(op.hash, toOperationRow(op, assetId));
      if (pushed && !parentIds.has(op.hash)) parentIds.set(op.hash, pushed.id);
    }
  }

  for (const { op, assetId } of listed) {
    if (!isParent(op)) {
      push(op.hash, toOperationRow(op, assetId, parentIds.get(op.hash)));
    }
  }

  const allOperations = [...groups.values()]
    .sort(pendingThenNewestFirst)
    .flatMap(group => group.rows);

  const operations = filterAsset
    ? allOperations.filter(operation => operation.assetId === filterAsset)
    : allOperations;

  return {
    operations,
    ...(page.next ? { nextCursor: page.next } : {}),
  };
}
