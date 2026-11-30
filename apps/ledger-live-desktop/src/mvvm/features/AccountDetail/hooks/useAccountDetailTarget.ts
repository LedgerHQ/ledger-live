import { useMemo } from "react";
import { accountsSlice, type AccountUUID } from "@domain/entity-account";
import { useSelector } from "LLD/hooks/redux";
import type { State } from "~/renderer/reducers";
import { matchAccountRoute } from "../utils/matchAccountRoute";
import type { AccountDetailTarget } from "../types";
import { useAccountTargetFromRouteParams } from "./useRouteAccountTarget";

const { selectAccountCurrency } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

export function useAccountTarget(
  accountUUID: AccountUUID | undefined,
): AccountDetailTarget | undefined {
  const currency = useSelector(state =>
    accountUUID ? selectAccountCurrency(state, accountUUID) : undefined,
  );
  return useMemo(
    () => (accountUUID && currency ? { accountUUID, currency } : undefined),
    [accountUUID, currency],
  );
}

export function useAccountTargetFromPathname(pathname: string): AccountDetailTarget | undefined {
  const route = useAccountTargetFromRouteParams(matchAccountRoute(pathname));
  return useAccountTarget(route.kind === "unknown" ? undefined : route.accountUUID);
}
