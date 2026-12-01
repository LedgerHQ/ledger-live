import { useCallback, useMemo, useState } from "react";
import type { CryptoAssetsListToolProps } from "../types";
import { copy } from "./copy";
import { FAMILY_OPTIONS, PAGE_SIZE_OPTIONS } from "./constants";
import { type TokenDetail, toDetails, toLabel } from "./details";

export interface OutputFieldRow {
  readonly value: string;
  readonly label: string;
  readonly checked: boolean;
  readonly toggle: () => void;
}

export interface TokenRow {
  readonly id: string;
  readonly name: string;
  readonly ticker: string;
  readonly delisted: boolean;
  readonly isExpanded: boolean;
  readonly details: readonly TokenDetail[];
  readonly toggle: () => void;
  readonly copyId: () => void;
}

/** Local UI state of the tool: whether the options are open and which tokens are expanded. */
export function useCryptoAssetsListViewModel({
  query,
  setQuery,
  resetQuery,
  outputFields,
  tokens,
  isLoading,
  error,
  loadNext,
  hasRead,
  read,
  copyToClipboard,
}: CryptoAssetsListToolProps) {
  const [isOptionsOpen, setIsOptionsOpen] = useState(true);
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(new Set());

  const fields = useMemo<readonly OutputFieldRow[]>(
    () =>
      outputFields.map(value => ({
        value,
        label: toLabel(value),
        checked: query.output.includes(value),
        toggle: () =>
          setQuery({
            output: query.output.includes(value)
              ? query.output.filter(field => field !== value)
              : [...query.output, value],
          }),
      })),
    [outputFields, query.output, setQuery],
  );

  const toggleToken = useCallback(
    (id: string) =>
      setExpandedIds(current => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    [],
  );

  const rows = useMemo<readonly TokenRow[]>(
    () =>
      tokens.map(token => ({
        id: token.id,
        name: token.name,
        ticker: token.ticker,
        delisted: token.delisted,
        isExpanded: expandedIds.has(token.id),
        details: toDetails(token),
        toggle: () => toggleToken(token.id),
        copyId: () => copyToClipboard(token.id),
      })),
    [tokens, expandedIds, toggleToken, copyToClipboard],
  );

  return {
    options: {
      families: FAMILY_OPTIONS,
      pageSizes: PAGE_SIZE_OPTIONS,
      family: query.networkFamily,
      setFamily: (networkFamily: string) => setQuery({ networkFamily }),
      pageSize: query.pageSize,
      setPageSize: (pageSize: string) => setQuery({ pageSize }),
      limit: query.limit,
      setLimit: (limit: string) => setQuery({ limit }),
      ref: query.ref,
      setRef: (ref: string) => setQuery({ ref }),
      fields,
      selectedCount: query.output.length,
      selectAll: () => setQuery({ output: outputFields }),
      selectNone: () => setQuery({ output: [] }),
      reset: resetQuery,
      isOpen: isOptionsOpen,
      toggleOpen: () => setIsOptionsOpen(open => !open),
    },
    list: {
      rows,
      isLoading,
      error,
      isNotRead: !hasRead,
      isEmpty: hasRead && !isLoading && !error && rows.length === 0,
      count: rows.length,
      expandedCount: expandedIds.size,
      collapseAll: () => setExpandedIds(new Set()),
      read,
      readLabel: hasRead ? copy.refresh : copy.read,
      loadMore: loadNext,
    },
  };
}

type CryptoAssetsListViewModel = ReturnType<typeof useCryptoAssetsListViewModel>;
export type OptionsModel = CryptoAssetsListViewModel["options"];
export type ListModel = CryptoAssetsListViewModel["list"];
