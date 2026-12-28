import type { CardanoCoinConfig } from "@ledgerhq/coin-cardano/config";
import {
  getDRep as getDRepByConfig,
  listDReps as listDRepsByConfig,
  type DRep,
  type DRepPage,
} from "@ledgerhq/coin-cardano/logic/dReps";
import { formatDRepId, parseDRepId } from "@ledgerhq/coin-cardano/logic/voteTarget";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { getCurrencyConfiguration } from "../../config";

export type { DRep, DRepPage } from "@ledgerhq/coin-cardano/logic/dReps";
export {
  getCurrentVoteDelegation,
  type CurrentVoteDelegation,
} from "@ledgerhq/coin-cardano/logic/currentVoteDelegation";
export {
  getVoteDelegationEffect,
  isVoteAlreadyInForce,
  type VoteDelegationEffect,
} from "@ledgerhq/coin-cardano/logic/voteDelegationEffect";
export {
  canPrepareUndelegation,
  getUndelegationPreparation,
  type UndelegationPreparation,
} from "@ledgerhq/coin-cardano/logic/undelegationPreparation";
export {
  getDeregistrationKind,
  type DeregistrationKind,
} from "@ledgerhq/coin-cardano/logic/deregistrationKind";
export {
  getClaimedRewards,
  getClaimRewardAction,
  getClaimRewardError,
  type ClaimRewardAction,
} from "@ledgerhq/coin-cardano/logic/claimReward";
export { isTransactionRejected } from "@ledgerhq/coin-cardano/api/submitTransaction";

/**
 * One page of the DReps that can be chosen. A page can be empty and still have a `nextPageNo`: the
 * list goes on there. Throws on a backend failure.
 */
export function listDReps(
  currency: CryptoCurrency,
  params?: { search?: string; pageNo?: number; limit?: number },
): Promise<DRepPage> {
  return listDRepsByConfig(getCurrencyConfiguration<CardanoCoinConfig>(currency.id), params);
}

const DREP_CACHE_TTL_MS = 5 * 60 * 1000;
const dRepCache = new Map<string, { expiresAt: number; dRep: Promise<DRep | undefined> }>();

/**
 * The DRep with this ID, retired or not, or undefined when the backend does not know it.
 * Answers are kept for a few minutes per backend and DRep ID; a failure is not kept.
 */
export async function getDRep(currency: CryptoCurrency, dRepId: string): Promise<DRep | undefined> {
  const canonicalId = formatDRepId(parseDRepId(dRepId));
  const config = getCurrencyConfiguration<CardanoCoinConfig>(currency.id);
  const key = `${config.api.url}:${canonicalId}`;
  const cached = dRepCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.dRep;

  const dRep = getDRepByConfig(config, canonicalId);
  const now = Date.now();
  for (const [cachedKey, { expiresAt }] of dRepCache) {
    if (expiresAt <= now) dRepCache.delete(cachedKey);
  }
  dRepCache.set(key, { expiresAt: now + DREP_CACHE_TTL_MS, dRep });
  dRep.catch(() => {
    if (dRepCache.get(key)?.dRep === dRep) dRepCache.delete(key);
  });
  return dRep;
}

export function clearDRepCache(): void {
  dRepCache.clear();
}
