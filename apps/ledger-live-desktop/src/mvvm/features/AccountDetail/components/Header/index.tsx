import React, { Suspense } from "react";
import type { Account } from "@ledgerhq/types-live";
import { AccountSettings } from "@features/flow-account-detail-settings/web";
import { useManageAssetsAction } from "LLD/hooks/useManageAssetsAction";
import { useLegacyAccount } from "../../hooks/legacy/useLegacyAccount";
import type { AccountDetailTarget } from "../../types";
import { HeaderView } from "./HeaderView";
import { useAccountDetailSettingsAdapter } from "./useAccountDetailSettingsAdapter";
import { useAccountSettingsTracking } from "./useAccountSettingsTracking";
import { useHeaderViewModel } from "./useHeaderViewModel";

type Props = Readonly<{ target: AccountDetailTarget }>;

type SettingsProps = Readonly<{
  account: Account;
  target: AccountDetailTarget;
  isOpen: boolean;
  onClose: () => void;
}>;

function HeaderAccountSettings({ account, target, isOpen, onClose }: SettingsProps) {
  const accountSettingsAdapter = useAccountDetailSettingsAdapter(target.accountUUID);
  const onSettingsEvent = useAccountSettingsTracking(target);
  const onManageAssets = useManageAssetsAction(account);

  return (
    <AccountSettings
      account={account}
      adapter={accountSettingsAdapter}
      isOpen={isOpen}
      onClose={onClose}
      onEvent={onSettingsEvent}
      onManageAssets={onManageAssets}
      testID="account-detail-settings-dialog"
    />
  );
}

export function Header({ target }: Props) {
  const viewModel = useHeaderViewModel(target);
  const legacyAccount = useLegacyAccount(target.accountUUID);

  return (
    <>
      <HeaderView viewModel={viewModel} />
      {legacyAccount ? (
        <Suspense fallback={null}>
          <HeaderAccountSettings
            account={legacyAccount}
            target={target}
            isOpen={viewModel.isSettingsOpen}
            onClose={viewModel.onCloseSettings}
          />
        </Suspense>
      ) : null}
    </>
  );
}
