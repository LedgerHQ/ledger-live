import { useCallback, useMemo, useRef, useState } from "react";
import invariant from "invariant";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { useTokenOptions } from "@ledgerhq/live-common/families/xrp/react";
import { track } from "@shared/analytics";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import { useSelector } from "~/context/hooks";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { NavigatorName, ScreenName } from "~/const";
import { blacklistedTokenIdsSelector } from "~/reducers/settings";

export type Props = StackNavigatorProps<
  BaseNavigatorStackParamList,
  ScreenName.XrpAddTokenSelectToken
>;

function isMatchingSearch(token: TokenCurrency, search: string) {
  return [token.name, token.ticker].some(field => field.toLowerCase().includes(search));
}

function getTokenLabel(token: TokenCurrency) {
  return `${token.name}\n${token.ticker}`.toLowerCase();
}

function getIdsSharingNameAndTicker(tokens: TokenCurrency[]): ReadonlySet<string> {
  const labelCounts = new Map<string, number>();

  for (const token of tokens) {
    const label = getTokenLabel(token);
    labelCounts.set(label, (labelCounts.get(label) ?? 0) + 1);
  }

  const sharingTokens = tokens.filter(token => (labelCounts.get(getTokenLabel(token)) ?? 0) > 1);

  return new Set(sharingTokens.map(token => token.id));
}

export function useSelectTokenViewModel({ navigation, route }: Props) {
  const { account } = useAccountScreen(route);
  invariant(account?.type === "Account", "xrp: account required");

  const hiddenTokenIds = useSelector(blacklistedTokenIdsSelector);
  const { options, isLoading, isError, loadNext, retry } = useTokenOptions(account, hiddenTokenIds);
  const [search, setSearch] = useState("");
  // The sheet reports a close when its route goes away: it must not pop the screen opened in its place
  const isClosingRef = useRef(false);

  const idsSharingNameAndTicker = useMemo(() => getIdsSharingNameAndTicker(options), [options]);

  const tokens = useMemo(() => {
    const query = search.trim().toLowerCase();

    return options.filter(token => isMatchingSearch(token, query));
  }, [options, search]);

  const onSelectToken = useCallback(
    (token: TokenCurrency) => {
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
      isClosingRef.current = true;
      navigation.replace(NavigatorName.XrpAddTokenFlow, {
        screen: ScreenName.XrpAddTokenReview,
        params: { token, accountId: account.id },
      });
    },
    [account.currency.ticker, account.currency.id, account.id, navigation],
  );

  const onClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    navigation.pop();
  }, [navigation]);

  const isListLoaded = !isLoading && !isError;

  return {
    tokens,
    idsSharingNameAndTicker,
    search,
    isLoading,
    isError,
    onClose,
    onSelectToken,
    onChangeSearch: setSearch,
    onRetry: () => void retry(),
    onEndReached: () => void loadNext?.(),
    isEmpty: isListLoaded && options.length === 0,
  };
}
