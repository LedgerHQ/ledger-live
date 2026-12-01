import type { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import BigNumber from "bignumber.js";
import { Observable, Subject } from "rxjs";
import { PRELOAD_MAX_AGE } from "../logic";
import type { CeloContext } from "../config";
import { getValidatorGroups } from "../network";
import type { CeloPreloadData, CeloValidatorGroup } from "../types";

let currentCeloPreloadedData: CeloPreloadData = {
  validatorGroups: [],
};

function fromHydrateValidator(
  validatorGroupRaw: Record<string, string | number>,
): CeloValidatorGroup {
  return {
    address: validatorGroupRaw.address.toString(),
    name: validatorGroupRaw.name.toString(),
    votes: new BigNumber(validatorGroupRaw.votes),
  };
}

function fromHydratePreloadData(data: unknown): CeloPreloadData {
  let validatorGroups: CeloValidatorGroup[] = [];
  if (typeof data === "object" && data && "validatorGroups" in data) {
    if (Array.isArray(data.validatorGroups)) {
      validatorGroups = data.validatorGroups.map(fromHydrateValidator);
    }
  }

  return {
    validatorGroups,
  };
}

const updates = new Subject<CeloPreloadData>();
export function getCurrentCeloPreloadData(): CeloPreloadData {
  return currentCeloPreloadedData;
}
function setCeloPreloadData(data: CeloPreloadData) {
  if (data === currentCeloPreloadedData) return;
  currentCeloPreloadedData = data;
  updates.next(data);
}
export function getCeloPreloadDataUpdates(): Observable<CeloPreloadData> {
  return updates.asObservable();
}

export const getPreloadStrategy = () => ({
  preloadMaxAge: PRELOAD_MAX_AGE,
});

export const makePreload =
  (context: CeloContext) =>
  async (currency: CryptoCurrency): Promise<CeloPreloadData> => {
    const { validatorGroups: previousValidatorGroups } = currentCeloPreloadedData;
    let validatorGroups = previousValidatorGroups;

    // Always refetch (gated by preloadMaxAge); guarding on the hydrated list would pin it forever.
    context.logger("celo/preload", "refreshing celo validatorGroups...");
    try {
      validatorGroups = await getValidatorGroups(await context.config(currency.id));
    } catch (error) {
      context.logger("celo/preload", "failed to fetch validatorGroups", { error });
    }

    return { validatorGroups };
  };

export const makeHydrate = (context: CeloContext) => (data: unknown) => {
  const hydrated = fromHydratePreloadData(data);
  context.logger(
    "celo/preload",
    "hydrate " + hydrated.validatorGroups.length + " celo validatorGroups",
  );
  setCeloPreloadData(hydrated);
};
