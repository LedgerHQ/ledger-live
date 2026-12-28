import React from "react";
import { useTranslation } from "react-i18next";
import { Banner } from "@ledgerhq/lumen-ui-react";
import {
  getPerpsUiUseCase,
  PERPS_UI_USE_CASE,
} from "@ledgerhq/live-common/wallet-api/ModularDrawer/uiUseCase";
import { AddAccountButton } from "./components/AddAccountButton";
import { AccountSelectorContent } from "./components/AccountSelectorContent";
import { AccountLike, Account } from "@ledgerhq/types-live";
import { CryptoOrTokenCurrency } from "@domain/entity-currency";
import { useDetailedAccounts } from "../../hooks/useDetailedAccounts";
import TrackDialogScreen from "../../analytics/TrackDialogScreen";
import {
  MODULAR_DIALOG_PAGE_NAME,
  ModularDialogEventName,
} from "../../analytics/modularDialog.types";

type Props = {
  asset: CryptoOrTokenCurrency;
  hideAddAccountButton?: boolean;
  overridePageName?: ModularDialogEventName;
  uiUseCase?: string;
  onAccountSelected: (account: AccountLike, parentAccount?: Account) => void;
};

export const AccountSelector = ({
  asset,
  onAccountSelected,
  hideAddAccountButton,
  overridePageName,
  uiUseCase,
}: Props) => {
  const { t } = useTranslation();
  const { detailedAccounts, accounts, onAddAccountClick } = useDetailedAccounts(
    asset,
    onAccountSelected,
  );

  const BottomComponent = (
    <>
      {getPerpsUiUseCase(uiUseCase) === PERPS_UI_USE_CASE.legacy && (
        <Banner
          appearance="info"
          title={t("drawers.selectAccount.perpetualsBanner")}
          className="mt-16"
        />
      )}
      <div className="my-16 flex flex-[0_1_auto] px-8">
        <AddAccountButton onAddAccountClick={onAddAccountClick} />
      </div>
    </>
  );

  return (
    <>
      <TrackDialogScreen
        page={overridePageName ?? MODULAR_DIALOG_PAGE_NAME.MODULAR_ACCOUNT_SELECTION}
      />
      <AccountSelectorContent
        accounts={accounts}
        detailedAccounts={detailedAccounts}
        onAccountSelected={onAccountSelected}
        bottomComponent={!hideAddAccountButton && BottomComponent}
      />
    </>
  );
};
