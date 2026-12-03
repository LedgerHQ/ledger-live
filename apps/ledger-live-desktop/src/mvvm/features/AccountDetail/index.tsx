import React from "react";
import { SyncOneAccountOnMount } from "@ledgerhq/live-common/bridge/react/index";
import type { AccountUUID } from "@domain/entity-account";
import { AccountDetailView } from "./AccountDetailView";
import { useLegacyAccountId } from "./hooks/legacy/useLegacyAccount";
import { useRefreshOnLegacySync } from "./hooks/legacy/useRefreshOnLegacySync";
import { useAccountDetailViewModel } from "./hooks/useAccountDetailViewModel";
import { useAccountPageTracking } from "./hooks/useAccountPageTracking";
import type { AccountDetailTarget } from "./types";

const AccountPageTracking = ({ target }: Readonly<{ target: AccountDetailTarget }>) => {
  useAccountPageTracking(target);
  return null;
};

const LegacyAccountSync = ({ accountUUID }: Readonly<{ accountUUID: AccountUUID }>) => {
  const legacyAccountId = useLegacyAccountId(accountUUID);
  useRefreshOnLegacySync(accountUUID);
  return legacyAccountId ? (
    <SyncOneAccountOnMount reason="view-account" priority={10} accountId={legacyAccountId} />
  ) : null;
};

const AccountDetail = () => {
  const viewModel = useAccountDetailViewModel();

  if (viewModel.mode === "redirecting") return null;

  const { target } = viewModel;

  return (
    <>
      <AccountPageTracking target={target} />
      <LegacyAccountSync accountUUID={target.accountUUID} />
      <AccountDetailView key={target.accountUUID} target={target} />
    </>
  );
};

export default AccountDetail;
