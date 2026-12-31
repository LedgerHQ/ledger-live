import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type {
  ListOperationsOptions,
  Operation,
  Page,
} from "@ledgerhq/coin-module-framework/api/index";
import type { PolkadotCoinConfig } from "../config";
import { listOperations } from "./listOperations";

export async function listOperationsPage(
  logger: Logger,
  config: PolkadotCoinConfig,
  address: string,
  { minHeight, cursor, limit }: ListOperationsOptions,
): Promise<Page<Operation>> {
  const [allSinceMinHeight] = await listOperations(logger, config, address, {
    startAt: minHeight,
  });
  const start = cursor === undefined ? 0 : allSinceMinHeight.findIndex(op => op.id === cursor) + 1;
  if (cursor !== undefined && start === 0) {
    throw new Error(`Unknown operations cursor: ${String(cursor)}`);
  }
  const items = limit
    ? allSinceMinHeight.slice(start, start + limit)
    : allSinceMinHeight.slice(start);
  const hasMore = start + items.length < allSinceMinHeight.length;
  return hasMore ? { items, next: items[items.length - 1].id } : { items };
}
