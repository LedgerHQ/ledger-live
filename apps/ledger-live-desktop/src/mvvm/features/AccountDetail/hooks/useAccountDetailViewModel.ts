import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { ACCOUNTS_SIDEBAR_PATH } from "LLD/components/SideBar/utils";
import { getAccountUrl } from "~/renderer/utils";
import type { AccountDetailViewModel } from "../types";
import { useAccountTarget } from "./useAccountDetailTarget";
import { useLegacyAccountId } from "./legacy/useLegacyAccount";
import { useRouteAccountTarget, type RouteAccountTarget } from "./useRouteAccountTarget";

type Redirect = Readonly<{ path: string; keepsLocationState: boolean }>;

function getRedirect(
  route: RouteAccountTarget,
  hasTarget: boolean,
  mainLegacyId: string | undefined,
  accountsPath: string,
): Redirect | undefined {
  if (route.kind === "unknown" || !hasTarget)
    return { path: accountsPath, keepsLocationState: false };
  if (route.kind === "token") {
    return mainLegacyId
      ? { path: getAccountUrl(mainLegacyId), keepsLocationState: true }
      : { path: accountsPath, keepsLocationState: false };
  }
  return undefined;
}

export function useAccountDetailViewModel(): AccountDetailViewModel {
  const navigate = useNavigate();
  const { state: locationState } = useLocation();
  const route = useRouteAccountTarget();
  const accountUUID = route.kind === "unknown" ? undefined : route.accountUUID;
  const target = useAccountTarget(accountUUID);
  const mainLegacyId = useLegacyAccountId(accountUUID);
  const redirect = getRedirect(route, target !== undefined, mainLegacyId, ACCOUNTS_SIDEBAR_PATH);
  const redirectPath = redirect?.path;
  const redirectState = redirect?.keepsLocationState ? locationState : undefined;

  useEffect(() => {
    if (redirectPath) navigate(redirectPath, { replace: true, state: redirectState });
  }, [navigate, redirectPath, redirectState]);

  if (redirect || !target) return { mode: "redirecting" };
  return { mode: "ready", target };
}
