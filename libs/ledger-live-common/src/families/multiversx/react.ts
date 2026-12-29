import BigNumber from "bignumber.js";
import { useState, useMemo, useEffect } from "react";
import {
  getCurrentMultiversXPreloadData,
  getMultiversXPreloadDataUpdates,
} from "@ledgerhq/coin-multiversx/preload";
import { randomizeProviders } from "@ledgerhq/coin-multiversx/helpers/randomizeProviders";
import type { MultiversXCoinConfig } from "@ledgerhq/coin-multiversx/config";
import { createNetworkApi } from "@ledgerhq/coin-multiversx/network/api";
import { log } from "@ledgerhq/logs";
import { getCurrencyConfiguration } from "../../config";
import type { MultiversXProvider } from "./types";
import { MIN_DELEGATION_AMOUNT } from "./constants";

const PROVIDERS_MAX_AGE = 30 * 60 * 1000;
const PROVIDERS_RETRY_DELAY = 30 * 1000;
const providersByCurrency = new Map<
  string,
  { request: Promise<MultiversXProvider[]>; requestedAt: number }
>();

async function requestProviders(currencyId: string): Promise<MultiversXProvider[]> {
  const { apiEndpoint, delegationApiEndpoint } =
    getCurrencyConfiguration<MultiversXCoinConfig>(currencyId);
  return createNetworkApi(apiEndpoint, delegationApiEndpoint).getProviders();
}

function getProviders(currencyId: string): Promise<MultiversXProvider[]> {
  const cached = providersByCurrency.get(currencyId);
  if (cached && Date.now() - cached.requestedAt < PROVIDERS_MAX_AGE) return cached.request;

  const request = requestProviders(currencyId);
  providersByCurrency.set(currencyId, { request, requestedAt: Date.now() });
  request.catch(() => providersByCurrency.delete(currencyId));
  return request;
}

export function useMultiversXPreloadData() {
  const [state, setState] = useState(getCurrentMultiversXPreloadData);
  useEffect(() => {
    const sub = getMultiversXPreloadDataUpdates().subscribe(data => {
      setState(data);
    });
    return () => sub.unsubscribe();
  }, []);
  return state;
}

export function useMultiversXRandomizedValidators(): MultiversXProvider[] {
  const { validators } = useMultiversXPreloadData();
  return useMemo(() => randomizeProviders(validators), [validators]);
}

export function useMultiversXProviders(currencyId: string): MultiversXProvider[] {
  const [providers, setProviders] = useState<MultiversXProvider[]>([]);
  useEffect(() => {
    let mounted = true;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const loadProviders = () => {
      getProviders(currencyId).then(
        result => mounted && setProviders(result),
        error => {
          log("multiversx/providers", `failed to load providers: ${String(error)}`);
          if (mounted) retryTimer = setTimeout(loadProviders, PROVIDERS_RETRY_DELAY);
        },
      );
    };
    loadProviders();
    return () => {
      mounted = false;
      clearTimeout(retryTimer);
    };
  }, [currencyId]);
  return providers;
}

export function useMultiversXRandomizedProviders(currencyId: string): MultiversXProvider[] {
  const providers = useMultiversXProviders(currencyId);
  return useMemo(() => randomizeProviders(providers), [providers]);
}

type EnhancedValidator = MultiversXProvider & { disabled: boolean };

export function useSearchValidators(validators: MultiversXProvider[], search: string) {
  return useMemo(() => {
    const needle = search.toLowerCase();

    // Filter the providers such that they'll match the possible search criteria.
    const filter = (validator: MultiversXProvider) => {
      const [foundByContract, foundByName]: Array<boolean> = [
        validator.contract.toLowerCase().includes(needle),
        validator.identity.name ? validator.identity.name.toLowerCase().includes(needle) : false,
      ];

      return foundByName || foundByContract;
    };

    // Map the providers such that they'll be assigned the "disabled" key if conditions are met.
    const disable = (validator: MultiversXProvider): EnhancedValidator => {
      const [alpha, beta] = [validator.maxDelegationCap, validator.totalActiveStake];
      const delegative = alpha !== "0" && validator.withDelegationCap;
      const difference = new BigNumber(alpha).minus(beta);

      return Object.assign(validator, {
        disabled: delegative && difference.isLessThan(MIN_DELEGATION_AMOUNT),
      });
    };

    // Sort by total active stake (highest first).
    const items = [...validators]
      .sort((a, b) =>
        new BigNumber(b.totalActiveStake).comparedTo(new BigNumber(a.totalActiveStake)),
      )
      .map(disable);

    return search ? items.filter(filter) : items;
  }, [validators, search]);
}
