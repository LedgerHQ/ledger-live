import { isRecord, pickBorrowDepositParams } from "../internals";
import {
  BORROW_ENTRY_SOURCES,
  type BorrowAssetTarget,
  type BorrowEntry,
  type BorrowEntrySource,
} from "../types";

const BORROW_ENTRY_SOURCE_SET: ReadonlySet<string> = new Set(BORROW_ENTRY_SOURCES);

function isBorrowEntrySource(value: unknown): value is BorrowEntrySource {
  return typeof value === "string" && BORROW_ENTRY_SOURCE_SET.has(value);
}

/**
 * The entry of a `ledgerlive://borrow` deep link. The query is untrusted: only valid deposit params
 * are kept, and `source` is always `deeplink` whatever the link says.
 */
export function getBorrowDeeplinkEntry(query: unknown): BorrowEntry {
  return { ...pickBorrowDepositParams(query), source: "deeplink" };
}

export function getBorrowAssetEntry(target: BorrowAssetTarget): BorrowEntry {
  const currencyIdKey = target.role === "collateral" ? "collateralCurrencyId" : "loanCurrencyId";
  return { source: "asset_page", intent: "deposit", [currencyIdKey]: target.currencyId };
}

/**
 * Reads back an entry the host put in its navigation state. Returns `undefined` when the state
 * carries no entry, e.g. a navigation that is not a new Borrow entry.
 */
export function parseBorrowEntry(raw: unknown): BorrowEntry | undefined {
  if (!isRecord(raw) || !isBorrowEntrySource(raw.source)) return undefined;
  return { ...pickBorrowDepositParams(raw), source: raw.source };
}

/**
 * The inputs of the Borrow webview: the deposit entry params, then the host context, which an entry
 * can't override. An entry without deposit intent adds nothing, so the live app opens at its root.
 */
export function getBorrowWebviewInputs<HostInputs extends Readonly<Record<string, string>>>(
  entry: BorrowEntry | undefined,
  hostInputs: HostInputs,
): HostInputs & Readonly<Record<string, string>> {
  if (entry?.intent !== "deposit") return hostInputs;
  const entryInputs: Record<string, string> = {};
  for (const [key, value] of Object.entries(entry)) {
    if (value !== undefined) entryInputs[key] = value;
  }
  return { ...entryInputs, ...hostInputs };
}
