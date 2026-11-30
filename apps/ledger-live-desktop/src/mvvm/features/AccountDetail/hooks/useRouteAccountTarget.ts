import { useMemo } from "react";
import { useParams } from "react-router";
import {
  AccountIdSchema,
  TokenAccountIdSchema,
  accountsSlice,
  getParentId,
  type AccountsState,
  type AccountUUID,
} from "@domain/entity-account";
import { useSelector } from "LLD/hooks/redux";
import { useAccountIdFromRoute } from "~/renderer/hooks/useAccountIdFromRoute";
import { getAccountRouteSegments, type AccountRouteParams } from "../utils/getAccountRouteSegments";

export type RouteAccountTarget =
  | Readonly<{ kind: "account"; accountUUID: AccountUUID }>
  | Readonly<{ kind: "token"; accountUUID: AccountUUID }>
  | Readonly<{ kind: "unknown" }>;

const UNKNOWN: RouteAccountTarget = { kind: "unknown" };

const { selectAccountUUIDByLegacyId } = accountsSlice.getSelectors();

const uuidOf = (entries: AccountsState, id: string | undefined): AccountUUID | undefined => {
  const accountId = AccountIdSchema.safeParse(id);
  return accountId.success ? selectAccountUUIDByLegacyId(entries, accountId.data) : undefined;
};

export function resolveRouteAccountTarget(
  entries: AccountsState,
  accountId: string | undefined,
  parentAccountId: string | undefined,
): RouteAccountTarget {
  if (parentAccountId !== undefined) {
    const accountUUID = uuidOf(entries, parentAccountId);
    return accountUUID ? { kind: "token", accountUUID } : UNKNOWN;
  }
  const tokenAccountId = TokenAccountIdSchema.safeParse(accountId);
  if (tokenAccountId.success) {
    const accountUUID = uuidOf(entries, getParentId(tokenAccountId.data));
    return accountUUID ? { kind: "token", accountUUID } : UNKNOWN;
  }
  const accountUUID = uuidOf(entries, accountId);
  return accountUUID ? { kind: "account", accountUUID } : UNKNOWN;
}

export function useAccountTargetFromRouteParams(params: AccountRouteParams): RouteAccountTarget {
  const { accountSegment, parentSegment } = getAccountRouteSegments(params);
  const accountId = useAccountIdFromRoute(accountSegment);
  const parentAccountId = useAccountIdFromRoute(parentSegment);
  const entries = useSelector(state => state.accountEntries);

  return useMemo(
    () => resolveRouteAccountTarget(entries, accountId, parentAccountId),
    [entries, accountId, parentAccountId],
  );
}

export function useRouteAccountTarget(): RouteAccountTarget {
  return useAccountTargetFromRouteParams(useParams());
}
