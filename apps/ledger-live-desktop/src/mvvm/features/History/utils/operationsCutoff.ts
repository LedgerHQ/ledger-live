import type { AccountUUID } from "@domain/entity-account";
import type { OperationTableItem } from "../types";

export type LoadedOperationsWindow = {
  accountUUID: AccountUUID;
  hasMore: boolean;
  oldestLoadedAt: number | undefined;
};

export type OperationsCutoff = {
  cutoff: number | undefined;
  frontier: AccountUUID[];
};

const NOTHING_LOADED_YET = Number.POSITIVE_INFINITY;

export function operationsCutoff(windows: readonly LoadedOperationsWindow[]): OperationsCutoff {
  const unfinished = windows.filter(window => window.hasMore);
  if (unfinished.length === 0) return { cutoff: undefined, frontier: [] };

  const loadedUntil = (window: LoadedOperationsWindow) =>
    window.oldestLoadedAt ?? NOTHING_LOADED_YET;
  const cutoff = Math.max(...unfinished.map(loadedUntil));
  const frontier = unfinished
    .filter(window => loadedUntil(window) === cutoff)
    .map(window => window.accountUUID);
  return { cutoff, frontier };
}

export function withinCutoff(
  items: OperationTableItem[],
  cutoff: number | undefined,
): OperationTableItem[] {
  if (cutoff === undefined) return items;
  return items.filter(item => item.isPending || item.date.getTime() >= cutoff);
}
