import network from "@ledgerhq/live-network/network";
import type { CardanoCoinConfig } from "../config";
import type { APIGetDRepList } from "./api-types";

/** The backend rejects a page larger than this. */
export const MAX_DREP_PAGE_SIZE = 50;

/** `search` is a DRep name or a CIP-129 DRep ID. The backend omits retired DReps unless the search is an ID. */
export async function fetchDRepList(
  config: CardanoCoinConfig,
  search: string,
  pageNo: number,
  limit: number,
): Promise<APIGetDRepList> {
  const { data } = await network<APIGetDRepList>({
    method: "GET",
    url: `${config.api.url}/v1/drep/list`,
    params: { search, pageNo, limit },
  });
  if (!Array.isArray(data?.dRepList) || !Number.isSafeInteger(data.count) || data.count < 0) {
    throw new Error("cardano: the DRep list response has no dRepList or no valid count");
  }
  return data;
}
