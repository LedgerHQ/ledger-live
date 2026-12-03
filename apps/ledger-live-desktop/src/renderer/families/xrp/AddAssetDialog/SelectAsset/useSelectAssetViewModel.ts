import { useState } from "react";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { useTokenOptions } from "@ledgerhq/live-common/families/xrp/react";
import { isMatchingTokenSearch } from "@ledgerhq/live-common/families/xrp/tokens";
import type { Account } from "@ledgerhq/types-live";
import { track } from "@shared/analytics";
import type { AssetType } from "LLD/features/ModularDialog/types";

export function useSelectAssetViewModel(
  account: Account,
  onSelect: (token: TokenCurrency) => void,
) {
  const [search, setSearch] = useState("");
  const { options, isLoading, isError, loadNext, retry } = useTokenOptions(account);

  const query = search.trim().toLowerCase();
  const tokens = options.filter(token => isMatchingTokenSearch(token, query));
  const isLoaded = !isLoading && !isError;

  return {
    search,
    query,
    isLoading,
    isError,
    onChangeSearch: setSearch,
    onRetry: () => void retry(),
    onLoadNext: () => void loadNext?.(),
    onSelectAsset: (asset: AssetType) => {
      const token = tokens.find(({ id }) => id === asset.id);
      if (!token) return;

      track("button_clicked", {
        button: "select token",
        page: "step token",
        flow: "xrp_token",
        action: "add",
        currency: account.currency.ticker,
        currency_id: account.currency.id,
        asset: token.ticker,
        token_type: token.tokenType,
      });
      onSelect(token);
    },
    assets: tokens.map(token => ({ id: token.id, name: token.name, ticker: token.ticker })),
    hasNextPage: Boolean(loadNext),
    isEmpty: isLoaded && options.length === 0,
  };
}

export type SelectAssetViewModel = ReturnType<typeof useSelectAssetViewModel>;
