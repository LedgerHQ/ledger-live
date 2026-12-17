import { log } from "@ledgerhq/logs";
import { fetchDRepList, MAX_DREP_PAGE_SIZE } from "../api/getDReps";
import { CardanoDRepListError } from "../errors";
import type { APIDRep } from "../api/api-types";
import type { CardanoCoinConfig } from "../config";
import type { CardanoDelegation } from "../types";
import { formatDRepId, parseDRepId, voteTargetFromBackend } from "./voteTarget";

export type DRep = {
  /** CIP-129 DRep ID. */
  dRepId: string;
  name?: string;
  lastActivity?: Date;
  retired: boolean;
};

export type DRepPage = {
  dReps: Array<DRep>;
  /** Absent on the last page. */
  nextPageNo?: number;
};

function toDRep(entry: APIDRep): DRep | undefined {
  const target = voteTargetFromBackend(entry.hex);
  if (target?.type !== "drep") return undefined;

  const lastActivity = entry.active ? new Date(entry.active) : undefined;
  return {
    dRepId: target.dRepId,
    ...(entry.meta?.givenName && { name: entry.meta.givenName }),
    ...(lastActivity && !Number.isNaN(lastActivity.getTime()) && { lastActivity }),
    retired: entry.retired !== null && entry.retired !== undefined,
  };
}

/**
 * One page of the DReps that can be chosen: registered ones, matching `search` (a name or a DRep ID).
 * A page with no eligible DRep is skipped, so a page is empty only at the end of the list.
 * A backend failure throws a CardanoDRepListError with the number of the page that failed.
 */
export async function listDReps(
  config: CardanoCoinConfig,
  { search = "", pageNo = 1, limit = MAX_DREP_PAGE_SIZE } = {},
): Promise<DRepPage> {
  const pageSize = Math.max(1, Math.min(limit, MAX_DREP_PAGE_SIZE));
  for (let page = pageNo; ; page++) {
    const { count, dRepList } = await fetchDRepList(config, search, page, pageSize).catch(
      (error: unknown) => {
        throw new CardanoDRepListError(`cardano: DRep list page ${page} failed: ${String(error)}`, {
          pageNo: page,
          cause: error,
        });
      },
    );
    const hasNext = page * pageSize < count;
    const dReps = dRepList.flatMap(entry => toDRep(entry) ?? []).filter(({ retired }) => !retired);
    if (dReps.length > 0 || !hasNext) {
      return { dReps, ...(hasNext && { nextPageNo: page + 1 }) };
    }
  }
}

/**
 * The DRep with this ID, retired or not, or undefined when the backend does not know it.
 * Throws on an invalid ID and on a backend failure.
 */
export async function getDRep(
  config: CardanoCoinConfig,
  dRepId: string,
): Promise<DRep | undefined> {
  const canonicalId = formatDRepId(parseDRepId(dRepId));
  const { dRepList } = await fetchDRepList(config, canonicalId, 1, MAX_DREP_PAGE_SIZE);
  return dRepList.flatMap(entry => toDRep(entry) ?? []).find(d => d.dRepId === canonicalId);
}

/**
 * Adds the retirement of the delegated DRep, which the delegation endpoint does not report. When
 * the lookup fails, the retirement stays unknown.
 */
export async function withDRepRetirement(
  config: CardanoCoinConfig,
  delegation: CardanoDelegation | undefined,
): Promise<CardanoDelegation | undefined> {
  const target = voteTargetFromBackend(delegation?.dRepHex);
  if (!delegation || target?.type !== "drep") return delegation;

  try {
    const dRep = await getDRep(config, target.dRepId);
    return dRep ? { ...delegation, dRepRetired: dRep.retired } : delegation;
  } catch (error) {
    log("cardano", `DRep retirement lookup failed: ${String(error)}`);
    return delegation;
  }
}
