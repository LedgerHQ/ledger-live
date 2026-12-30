import { log } from "@ledgerhq/logs";
import { fetchDRepList, MAX_DREP_PAGE_SIZE, type DRepRequestOptions } from "../api/getDReps";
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
  /** Latest registration: registering again after a retirement moves it. */
  registeredAt?: Date;
  retired: boolean;
};

export type DRepPage = {
  dReps: Array<DRep>;
  /** Absent on the last page. */
  nextPageNo?: number;
};

const MAX_SKIPPED_PAGES = 5;
const STATUS_LOOKUP: DRepRequestOptions = { timeout: 10_000, retry: false };

function toValidDate(value: string | null | undefined): Date | undefined {
  const date = value ? new Date(value) : undefined;
  return date && !Number.isNaN(date.getTime()) ? date : undefined;
}

/** The name comes from metadata the DRep publishes, so it can have any shape. */
function toName(givenName: unknown): string | undefined {
  return typeof givenName === "string" ? givenName.trim() || undefined : undefined;
}

function toDRep(entry: APIDRep | null): DRep | undefined {
  if (typeof entry?.hex !== "string") return undefined;
  const target = voteTargetFromBackend(entry.hex);
  if (target?.type !== "drep") return undefined;

  const name = toName(entry.meta?.givenName);
  const lastActivity = toValidDate(entry.active);
  const registeredAt = toValidDate(entry.registered);
  return {
    dRepId: target.dRepId,
    ...(name && { name }),
    ...(lastActivity && { lastActivity }),
    ...(registeredAt && { registeredAt }),
    retired: entry.retired !== null && entry.retired !== undefined,
  };
}

/**
 * One page of the DReps that can be chosen: registered ones, matching `search` (a name or a DRep ID).
 * Pages with no eligible DRep are skipped, up to a few in a row; past that, the page is empty with a
 * `nextPageNo`. A backend failure throws a CardanoDRepListError with the number of the page that failed.
 */
export async function listDReps(
  config: CardanoCoinConfig,
  { search = "", pageNo = 1, limit = MAX_DREP_PAGE_SIZE } = {},
): Promise<DRepPage> {
  const pageSize = Math.max(1, Math.min(limit, MAX_DREP_PAGE_SIZE));
  const lastPageToRead = pageNo + MAX_SKIPPED_PAGES;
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
    if (dReps.length > 0 || !hasNext || page === lastPageToRead) {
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
  options?: DRepRequestOptions,
): Promise<DRep | undefined> {
  const canonicalId = formatDRepId(parseDRepId(dRepId));
  const { dRepList } = await fetchDRepList(config, canonicalId, 1, MAX_DREP_PAGE_SIZE, options);
  return dRepList.flatMap(entry => toDRep(entry) ?? []).find(d => d.dRepId === canonicalId);
}

/** Adds the retirement and registration date of the delegated DRep, which the delegation endpoint does not report. */
export async function withDRepStatus(
  config: CardanoCoinConfig,
  delegation: CardanoDelegation | undefined,
): Promise<CardanoDelegation | undefined> {
  const target = voteTargetFromBackend(delegation?.dRepHex);
  if (!delegation || target?.type !== "drep") return delegation;

  try {
    const dRep = await getDRep(config, target.dRepId, STATUS_LOOKUP);
    if (!dRep) return delegation;
    return {
      ...delegation,
      dRepRetired: dRep.retired,
      ...(dRep.registeredAt && { dRepRegisteredAt: dRep.registeredAt.toISOString() }),
    };
  } catch (error) {
    log("cardano", `DRep status lookup failed: ${String(error)}`);
    return delegation;
  }
}
