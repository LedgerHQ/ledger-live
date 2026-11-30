import { useCallback, useMemo, useState } from "react";
import type { DevToolsConfig } from "@devtools/registry";
import { ApiTokenResponseSchema } from "@domain/api-currency-token";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { useTokensData } from "@features/platform-currencies";
import { copyToClipboard } from "@shared/clipboard";

type CryptoAssetsListToolProps = Extract<
  DevToolsConfig[number],
  { id: "crypto-assets-list" }
>["config"];
type Query = CryptoAssetsListToolProps["query"];
type Token = CryptoAssetsListToolProps["tokens"][number];

const OUTPUT_FIELDS: readonly string[] = Object.keys(ApiTokenResponseSchema.shape);

const DEFAULT_QUERY: Query = {
  networkFamily: "ethereum",
  pageSize: "1000",
  limit: "",
  ref: "",
  output: OUTPUT_FIELDS,
};

/** An empty or not numeric limit asks for no limit. */
const toLimit = (draft: string): number | undefined => {
  const limit = Number(draft);
  return draft.trim() !== "" && Number.isFinite(limit) ? limit : undefined;
};

const toError = (error: unknown): string | undefined => (error ? String(error) : undefined);

const toParentCurrency = (parentCurrencyId: string): string | undefined => {
  const parent = findCryptoCurrencyById(parentCurrencyId);
  return parent && `${parent.name} (${parent.ticker})`;
};

export function useCryptoAssetsListToolProps(): CryptoAssetsListToolProps {
  const [query, setQueryState] = useState<Query>(DEFAULT_QUERY);
  const [hasRead, setHasRead] = useState(false);

  const setQuery = useCallback(
    (patch: Partial<Query>) => setQueryState(current => ({ ...current, ...patch })),
    [],
  );
  const resetQuery = useCallback(() => setQueryState(DEFAULT_QUERY), []);

  const { data, isLoading, error, loadNext, refetch } = useTokensData(
    {
      networkFamily: query.networkFamily,
      pageSize: Number(query.pageSize),
      output: query.output.length > 0 ? [...query.output] : undefined,
      limit: toLimit(query.limit),
      ref: query.ref === "" ? undefined : query.ref,
    },
    { skip: !hasRead },
  );

  const tokens = useMemo<readonly Token[]>(
    () =>
      (data?.tokens ?? []).map(token => ({
        id: token.id,
        name: token.name,
        ticker: token.ticker,
        delisted: Boolean(token.delisted),
        contractAddress: token.contractAddress || undefined,
        tokenType: token.tokenType || undefined,
        parentCurrency: toParentCurrency(token.parentCurrencyId),
        ledgerSignature: token.ledgerSignature,
        units: token.units,
      })),
    [data],
  );

  const read = useCallback(() => {
    if (hasRead) refetch();
    else setHasRead(true);
  }, [hasRead, refetch]);

  const copy = useCallback((text: string) => void copyToClipboard(text), []);

  return useMemo(
    () => ({
      query,
      setQuery,
      resetQuery,
      outputFields: OUTPUT_FIELDS,
      tokens,
      isLoading,
      error: toError(error),
      loadNext,
      hasRead,
      read,
      copyToClipboard: copy,
    }),
    [query, setQuery, resetQuery, tokens, isLoading, error, loadNext, hasRead, read, copy],
  );
}
